import React from 'react';

function normalizeContent(content) {
  return content
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return true;
      }

      return !/^([=-])\1{2,}$/.test(trimmed);
    })
    .join('\n');
}

function renderInline(text) {
  const nodes = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${match.index}-strong`} className="font-semibold text-[var(--white)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={`${match.index}-code`} className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[0.92em] text-[var(--gold-light)]">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`${match.index}-em`} className="italic text-[var(--white)]">
          {token.slice(1, -1)}
        </em>,
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function isOrderedListItem(line) {
  return /^\d+\.\s+/.test(line);
}

function isUnorderedListItem(line) {
  return /^[-*+]\s+/.test(line);
}

function getListItemText(line) {
  return line.replace(/^\d+\.\s+/, '').replace(/^[-*+]\s+/, '');
}

export default function MarkdownContent({ content }) {
  const lines = normalizeContent(content).split(/\r?\n/);
  const blocks = [];
  let currentParagraph = [];
  let currentList = null;

  const flushParagraph = () => {
    if (!currentParagraph.length) {
      return;
    }

    blocks.push({ type: 'paragraph', content: currentParagraph.join(' ') });
    currentParagraph = [];
  };

  const flushList = () => {
    if (!currentList) {
      return;
    }

    blocks.push(currentList);
    currentList = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2],
      });
      continue;
    }

    if (isOrderedListItem(line)) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(getListItemText(line));
      continue;
    }

    if (isUnorderedListItem(line)) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(getListItemText(line));
      continue;
    }

    flushList();
    currentParagraph.push(line.trim());
  }

  flushParagraph();
  flushList();

  return (
    <div className="markdown-content space-y-4 text-[var(--parchment)] leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const HeadingTag = `h${Math.min(block.level + 1, 4)}`;
          const headingClasses =
            block.level === 1
              ? 'text-2xl font-serif font-bold text-[var(--white)]'
              : block.level === 2
                ? 'text-xl font-serif font-bold text-[var(--white)]'
                : 'text-lg font-serif font-semibold text-[var(--white)]';

          return (
            <HeadingTag key={index} className={headingClasses}>
              {renderInline(block.content)}
            </HeadingTag>
          );
        }

        if (block.type === 'ol' || block.type === 'ul') {
          const ListTag = block.type === 'ol' ? 'ol' : 'ul';
          return (
            <ListTag
              key={index}
              className={`pl-6 ${block.type === 'ol' ? 'list-decimal' : 'list-disc'} space-y-3`}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="pl-2">
                  {renderInline(item)}
                </li>
              ))}
            </ListTag>
          );
        }

        return (
          <p key={index} className="m-0">
            {renderInline(block.content)}
          </p>
        );
      })}
    </div>
  );
}
