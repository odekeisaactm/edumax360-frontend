import React from 'react';

/**
 * A table heading that can be written sideways (reading bottom to top).
 *
 * The text is turned inside the cell, not the cell itself: iPhones ignore
 * writing-mode on table cells but still apply the rotation, which left the
 * headings upside down.
 */
export default function HeadCell({ vertical, length, style, title, children }: {
  vertical?: boolean;
  /** Height of the sideways text; longer names wrap to a second line. */
  length?: number;
  style: React.CSSProperties;
  title?: string;
  children: React.ReactNode;
}) {
  if (!vertical) return <th style={style} title={title}>{children}</th>;
  return (
    <th style={{ ...style, verticalAlign: 'middle' }} title={title}>
      <div style={{
        writingMode: 'vertical-rl', WebkitWritingMode: 'vertical-rl', transform: 'rotate(180deg)',
        height: length, margin: '0 auto', display: 'inline-block', textAlign: 'center',
      } as React.CSSProperties}>
        {children}
      </div>
    </th>
  );
}
