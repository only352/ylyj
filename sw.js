// Service Worker 版本
const CACHE_NAME = 'ylyj-v1';

// 需要缓存的文件
const urlsToCache = [
    './',
    './index.html'
];

// 安装事件 - 缓存文件
self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function(cache) {
                console.log('Opened cache');
                return cache.addAll(urlsToCache);
            })
            .then(function() {
                // 跳过等待，立即激活
                return self.skipWaiting();
            })
    );
});

// 激活事件 - 清理旧缓存
self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames.map(function(cacheName) {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(function() {
            // 立即接管所有页面
            return self.clients.claim();
        })
    );
});

// 获取事件 - 缓存优先
self.addEventListener('fetch', function(event) {
    event.respondWith(
        caches.match(event.request)
            .then(function(response) {
                // 缓存命中，返回缓存
                if (response) {
                    return response;
                }
                
                // 缓存未命中，从网络获取
                return fetch(event.request).then(function(response) {
                    // 检查是否是有效响应
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }
                    
                    // 克隆响应（因为响应只能使用一次）
                    var responseToCache = response.clone();
                    
                    caches.open(CACHE_NAME)
                        .then(function(cache) {
                            cache.put(event.request, responseToCache);
                        });
                    
                    return response;
                });
            })
            .catch(function() {
                // 网络和缓存都失败，返回离线提示
                return new Response('离线状态下无法加载此内容', {
                    status: 503,
                    statusText: 'Service Unavailable'
                });
            })
    );
});
