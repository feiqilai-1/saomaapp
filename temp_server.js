// server-mini.js - 超精简版
require('http').createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') return res.end();
    
    if (req.method === 'POST' && req.url === '/api/inventory/deduct') {
        let body = '';
        req.on('data', c => body += c);
        req.on('end', () => {
            console.log('-----------------------------------------------------------------------------');
            console.log('收到:', typeof body);
            res.end(JSON.stringify({ success: true }));
        });
    } else {
        res.statusCode = 404;
        res.end();
    }
}).listen(3000, () => console.log('Server running on port 3000'));