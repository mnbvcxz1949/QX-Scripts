
/**
 * AliceSW 搜索列表精准去广告
 * Quantumult X
 * 类型：script-response-body
 * 依据：HAR 实际抓包结构
 */

(function () {
    const body = $response.body;

    if (!body || !$request.url.includes("/search")) {
        $done({});
        return;
    }

    let removed = 0;

    const result = body.replace(
        /<article\b(?=[^>]*class="[^"]*\bfeed-pick\b")[^>]*>[\s\S]*?<\/article>/gi,
        function (card) {

            const isSearchFeed =
                /data-pick-placement=["']search_feed["']/i.test(card);

            const isSponsored =
                /rel=["'][^"']*\bsponsored\b/i.test(card);

            const hasAdLabel =
                /aria-label=["']广告：/i.test(card) ||
                /book-feature__meta[^>]*>广告<\/p>/i.test(card);

            if (isSearchFeed && isSponsored && hasAdLabel) {
                removed++;
                return "";
            }

            return card;
        }
    );

    $done({ body: result });
})();
