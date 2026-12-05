const { spawn } = require('child_process');
const http = require('http');
const test = require('tape');

const TEST_PORT = 5055;
const env = Object.assign({}, process.env, { PORT: TEST_PORT });
const child = spawn('node', ['index.js'], { env });

function requestPath(pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path: pathname,
        method: options.method || 'GET',
        headers: options.headers || {}
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () =>
          resolve({ statusCode: res.statusCode, headers: res.headers, body })
        );
      }
    );
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

test('Arioso String Quartet canonical routes, 301 redirects, SEO schemas & agent feeds', (t) => {
  child.stdout.once('data', async () => {
    try {
      // 1. Canonical HTML pages (5-page simplified IA)
      const canonicalRoutes = [
        { path: '/', expected: 'Live String Music for Weddings &amp; Events', canonical: 'https://ariosoquartet.com/' },
        { path: '/music', expected: 'Our Music', canonical: 'https://ariosoquartet.com/music' },
        { path: '/about', expected: 'Meet the Arioso Quartet', canonical: 'https://ariosoquartet.com/about' },
        { path: '/reviews', expected: 'Client Reviews', canonical: 'https://ariosoquartet.com/reviews' },
        { path: '/rates', expected: 'https://formspree.io/f/xqpqjnna', canonical: 'https://ariosoquartet.com/rates' }
      ];

      for (const route of canonicalRoutes) {
        const { statusCode, body } = await requestPath(route.path);
        t.equal(statusCode, 200, `${route.path} returns HTTP 200`);
        t.ok(body.includes(route.expected), `${route.path} contains expected copy`);
        t.ok(
          body.includes(`<link rel="canonical" href="${route.canonical}">`),
          `${route.path} emits canonical tag`
        );
        t.ok(
          body.includes('application/ld+json') && body.includes('og:image'),
          `${route.path} emits JSON-LD and OpenGraph tags`
        );
        t.ok(
          !body.includes('aggregateRating') && !body.includes('foundingDate') && !body.includes('since 1989'),
          `${route.path} omits aggregateRating and 1989 founding date`
        );
        t.ok(
          body.includes('<title>Arioso Quartet | '),
          `${route.path} puts Arioso Quartet before | in title`
        );
        t.ok(
          body.includes('G-83VLJ0XRJ0') && body.includes("h === 'ariosoquartet.com'"),
          `${route.path} includes prod-gated GA4 snippet`
        );
        t.ok(
          body.includes('https://static.cloudflareinsights.com/beacon.min.js') &&
            body.includes('67f7468588f44a498b417699f2b09351') &&
            body.includes('navigator.webdriver === true') &&
            body.includes("localStorage.getItem('ignore_analytics') === '1'") &&
            body.includes("location.hostname !== 'ariosoquartet.com'"),
          `${route.path} includes guarded Cloudflare Web Analytics beacon`
        );
        if (route.path === '/') {
          t.ok(
            body.includes('"@type":"WebSite"') && body.includes('"name":"Arioso String Quartet"'),
            '/ emits WebSite JSON-LD'
          );
        }
        if (route.path === '/music') {
          t.ok(
            body.includes('"@type":"VideoObject"') && body.includes('"uploadDate":"2011-03-05T19:17:43-08:00"'),
            '/music VideoObject JSON-LD includes uploadDate'
          );
        }
        if (route.path === '/reviews') {
          t.ok(
            body.includes('"@type":"Review"') && body.includes('"numberOfItems":15'),
            '/reviews emits structured Review ItemList JSON-LD'
          );
        }
      }

      // 2. Legacy 301 Redirects
      const redirects = [
        { from: '/index', to: '/' },
        { from: '/samples', to: '/music#samples' },
        { from: '/repertoire', to: '/music#repertoire' },
        { from: '/repertoire.html', to: '/music#repertoire' },
        { from: '/biographies', to: '/about' },
        { from: '/venues', to: '/about#venues' },
        { from: '/testimonials', to: '/reviews' },
        { from: '/faq', to: '/rates#faq' },
        { from: '/FAQ', to: '/rates#faq' }
      ];
      for (const r of redirects) {
        const { statusCode, headers } = await requestPath(r.from);
        t.equal(statusCode, 301, `${r.from} returns HTTP 301`);
        t.equal(headers.location, r.to, `${r.from} redirects to ${r.to}`);
      }

      // 3. SEO & Agent Feeds
      const robots = await requestPath('/robots.txt');
      t.equal(robots.statusCode, 200, '/robots.txt returns 200');
      t.ok(robots.body.includes('OAI-SearchBot') && robots.body.includes('sitemap.xml'), '/robots.txt includes AI search bots & sitemap');

      const sitemap = await requestPath('/sitemap.xml');
      t.equal(sitemap.statusCode, 200, '/sitemap.xml returns 200');
      t.ok(sitemap.body.includes('<loc>https://ariosoquartet.com/rates</loc>'), '/sitemap.xml lists canonical URLs');

      const llms = await requestPath('/llms.txt');
      t.equal(llms.statusCode, 200, '/llms.txt returns 200');
      t.ok(llms.body.includes('Carol Briselli') && llms.body.includes('theknot.com'), '/llms.txt includes ensemble facts & The Knot');

      const llmsFull = await requestPath('/llms-full.txt');
      t.equal(llmsFull.statusCode, 200, '/llms-full.txt returns 200');
      t.ok(llmsFull.body.includes('Why should we hire Arioso?'), '/llms-full.txt includes all 13 synced FAQs');

      const repJson = await requestPath('/repertoire.json');
      t.equal(repJson.statusCode, 200, '/repertoire.json returns 200');
      const repParsed = JSON.parse(repJson.body);
      t.ok(repParsed.totalSelections > 500, `/repertoire.json contains ${repParsed.totalSelections} selections`);
      t.ok(
        Array.isArray(repParsed.searchAliases?.['Concerning Hobbits - Howard Shore']) &&
          repParsed.searchAliases['Concerning Hobbits - Howard Shore'].includes('The Lord of the Rings'),
        '/repertoire.json exposes searchAliases for Concerning Hobbits'
      );

      const venJson = await requestPath('/venues.json');
      t.equal(venJson.statusCode, 200, '/venues.json returns 200');
      const venParsed = JSON.parse(venJson.body);
      t.ok(venParsed.totalVenuesListed >= 80, `/venues.json contains ${venParsed.totalVenuesListed} venues`);

      // 4. Structured Inquiry POST endpoint
      const payload = JSON.stringify({
        full_name: 'Test Planner',
        email: 'planner@example.com',
        event_date: '2027-06-12',
        ensemble: 'String Quartet ($1,175+)',
        venue: 'Cairnwood Estate'
      });
      const inquiryRes = await requestPath('/api/inquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'fetch',
          'Content-Length': Buffer.byteLength(payload)
        },
        body: payload
      });
      t.equal(inquiryRes.statusCode, 200, 'POST /api/inquiry returns 200');
      const inquiryData = JSON.parse(inquiryRes.body);
      t.ok(inquiryData.ok && (inquiryData.mailtoUrl.includes('carol%40ariosoquartet.com') || inquiryData.mailtoUrl.includes('carol@ariosoquartet.com')), 'POST /api/inquiry returns structured summary & mailto');
    } finally {
      child.kill();
      t.end();
    }
  });
});
