import type { FieldNode, OperationDefinitionNode, ValueNode } from 'graphql';
import { Kind, print } from 'graphql';

import { GET_PENDING_TRANSFER_TOTALS } from './scheduled-reversible-transactions';

/** Reads a GraphQL value as plain data, writing variables as `$name`. */
const plain = (value: ValueNode): unknown => {
  switch (value.kind) {
    case Kind.VARIABLE:
      return `$${value.name.value}`;
    case Kind.OBJECT:
      return Object.fromEntries(
        value.fields.map((field) => [field.name.value, plain(field.value)])
      );
    case Kind.LIST:
      return value.values.map(plain);
    case Kind.NULL:
      return null;
    case Kind.INT:
    case Kind.FLOAT:
      return Number(value.value);
    default:
      return value.value;
  }
};

const operation = GET_PENDING_TRANSFER_TOTALS.definitions.find(
  (node): node is OperationDefinitionNode =>
    node.kind === Kind.OPERATION_DEFINITION
);

const topLevelFields = () =>
  (operation?.selectionSet.selections ?? []).filter(
    (node): node is FieldNode => node.kind === Kind.FIELD
  );

const field = (alias: string) => {
  const found = topLevelFields().find(
    (node) => (node.alias ?? node.name).value === alias
  );
  if (!found) throw new Error(`Query has no field aliased ${alias}`);
  return found;
};

const whereOf = (alias: string) => {
  const where = field(alias).arguments?.find(
    (argument) => argument.name.value === 'where'
  );
  if (!where) throw new Error(`${alias} has no where argument`);
  return plain(where.value);
};

const selectsSumOfAmount = (alias: string) =>
  print(field(alias)).replace(/\s+/g, ' ');

describe('GET_PENDING_TRANSFER_TOTALS', () => {
  it('inbound sums PENDING transfers to the account', () => {
    expect(field('inbound').name.value).toBe(
      'scheduled_reversible_transfer_aggregate'
    );
    expect(whereOf('inbound')).toEqual({
      to_id: { _eq: '$id' },
      status: { _eq: 'PENDING' }
    });
    expect(selectsSumOfAmount('inbound')).toContain(
      '{ aggregate { sum { amount } } }'
    );
  });

  it('outbound sums PENDING transfers from the account', () => {
    expect(field('outbound').name.value).toBe(
      'scheduled_reversible_transfer_aggregate'
    );
    expect(whereOf('outbound')).toEqual({
      from_id: { _eq: '$id' },
      status: { _eq: 'PENDING' }
    });
    expect(selectsSumOfAmount('outbound')).toContain(
      '{ aggregate { sum { amount } } }'
    );
  });

  it('fetches only the two sums, no transfer rows', () => {
    expect(topLevelFields().map((node) => node.name.value)).toEqual([
      'scheduled_reversible_transfer_aggregate',
      'scheduled_reversible_transfer_aggregate'
    ]);
  });
});
