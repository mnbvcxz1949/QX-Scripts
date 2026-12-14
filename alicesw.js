
/**
 * AliceSW 搜索列表广告清理
 * Quantumult X
 * 类型：script-response-body
 */

const body = $response.body;

if (!body || !$request.url.includes("/search")) {
  $done({});
} else {
  const tokens = /<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g;
  const stack = [];
  const candidates = [];

  let match;

  while ((match = tokens.exec(body)) !== null) {
    const token = match[0];

    if (token.startsWith("<!--")) continue;

    if (token.startsWith("</")) {
      const tag = token.match(/^<\/\s*([\w:-]+)/);
      if (!tag) continue;

      const name = tag[1].toLowerCase();

      for (let i = stack.length - 1; i >= 0; i--) {
        const node = stack[i];

        if (node.tag === name) {
          node.end = tokens.lastIndex;

          if (
            node.text.includes("广告") &&
            node.external &&
            node.end - node.start < 20000
          ) {
            candidates.push(node);
          }

          stack.length = i;
          break;
        }
      }
    } else if (token.startsWith("<")) {
      const tag = token.match(/^<\s*([\w:-]+)/);
      if (!tag) continue;

      const name = tag[1].toLowerCase();

      const node = {
        tag: name,
        start: match.index,
        end: tokens.lastIndex,
        text: "",
        external: false
      };

      const href = token.match(/\bhref\s*=\s*["']([^"']+)/i);

      if (
        href &&
        /^https?:\/\//i.test(href[1]) &&
        !/^https?:\/\/([^/]+\.)?alicesw\.com(?:[/:?#]|$)/i.test(href[1])
      ) {
        node.external = true;
      }

      if (stack.length) {
        const parent = stack[stack.length - 1];
        if (node.external) parent.external = true;
      }

      if (!/\/\s*>$/.test(token) &&
          !["img", "br", "hr", "input", "meta", "link"].includes(name)) {
        stack.push(node);
      }
    } else {
      for (const node of stack) {
        node.text += token;
      }
    }
  }

  // 选择最小的广告卡片节点，避免删除整个列表
  candidates.sort((a, b) =>
    (a.end - a.start) - (b.end - b.start)
  );

  const removals = [];

  for (const node of candidates) {
    if (
      !removals.some(r =>
        node.start >= r.start && node.end <= r.end
      )
    ) {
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
}
