
/**
 * AliceSW 搜索列表去广告
 * Quantumult X
 * script-response-body
 */

(function () {
  const body = $response.body;

  if (!body || !/\/search(?:\?|$)/.test($request.url)) {
    $done({});
    return;
  }

  const voidTags = new Set([
    "img", "br", "hr", "input", "meta",
    "link", "source", "area", "base",
    "embed", "param", "wbr"
  ]);

  const blockTags = new Set([
    "div", "li", "article", "section"
  ]);

  const stack = [];
  const candidates = [];

  const tokens = /<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g;
  let match;

  while ((match = tokens.exec(body)) !== null) {
    const token = match[0];

    if (token.startsWith("<!--")) continue;

    if (token.startsWith("</")) {
      const m = token.match(/^<\/\s*([\w:-]+)/);
      if (!m) continue;

      const name = m[1].toLowerCase();

      for (let i = stack.length - 1; i >= 0; i--) {
        const node = stack[i];

        if (node.tag === name) {
          node.end = tokens.lastIndex;

          const adCount = (node.text.match(/广告/g) || []).length;
          const size = node.end - node.start;

          if (
            blockTags.has(node.tag) &&
            adCount >= 1 &&
            adCount <= 2 &&
            node.external &&
            size >= 100 &&
            size <= 5000
          ) {
            candidates.push(node);
          }

          stack.length = i;
          break;
        }
      }

    } else if (token.startsWith("<")) {
      const m = token.match(/^<\s*([\w:-]+)/);
      if (!m) continue;

      const name = m[1].toLowerCase();

      const node = {
        tag: name,
        start: match.index,
        end: tokens.lastIndex,
        text: "",
        external: false
      };

      const href = token.match(
        /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
      );

      const link = href && (href[1] || href[2] || href[3]);

      if (
        link &&
        /^https?:\/\//i.test(link) &&
        !/^https?:\/\/([^/]+\.)?alicesw\.com(?:[/:?#]|$)/i.test(link)
      ) {
        for (const parent of stack) {
          parent.external = true;
        }
        node.external = true;
      }

      if (!token.endsWith("/>") && !voidTags.has(name)) {
        stack.push(node);
      }

    } else {
      for (const node of stack) {
        node.text += token;
      }
    }
  }

  // 优先选择完整广告卡片，而非内部小元素
  candidates.sort((a, b) =>
    (b.end - b.start) - (a.end - a.start)
  );

  const removals = [];

  for (const node of candidates) {
    const overlaps = removals.some(r =>
      node.start < r.end && node.end > r.start
    );

    if (!overlaps) {
      removals.push(node);
    }
  }

  let result = body;

  removals.sort((a, b) => b.start - a.start);

  for (const node of removals) {
    result =
      result.slice(0, node.start) +
      result.slice(node.end);
  }

  $done({ body: result });
})();
