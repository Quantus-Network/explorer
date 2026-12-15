import { fireEvent, render } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { TransactionNotIndexed } from './TransactionNotIndexed';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  navigator: dom.window.navigator,
  IS_REACT_ACT_ENVIRONMENT: true
});

const HASH = `0x${'ab'.repeat(32)}`;

describe('TransactionNotIndexed', () => {
  it('shows the not indexed yet title and the full hash', () => {
    const view = render(
      <TransactionNotIndexed hash={HASH} onCheckNow={() => {}} />
    );

    expect(view.getByText('Not indexed yet')).toBeTruthy();
    expect(view.getByText(HASH)).toBeTruthy();
  });

  it('calls onCheckNow when Check now is clicked', () => {
    const onCheckNow = jest.fn();
    const view = render(
      <TransactionNotIndexed hash={HASH} onCheckNow={onCheckNow} />
    );

    fireEvent.click(view.getByRole('button', { name: 'Check now' }));

    expect(onCheckNow).toHaveBeenCalledTimes(1);
  });
});
