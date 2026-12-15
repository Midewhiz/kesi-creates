(function () {
    "use strict";

    var hero = document.querySelector("[data-artcraft-hero]");
    var canvas = document.querySelector("[data-artcraft-canvas]");
    if (!hero || !canvas || !canvas.getContext) return;

    var context = canvas.getContext("2d", { alpha: true });
    if (!context) return;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var imageSources = [
        { src: "asset/images/hero/editorial.webp", fit: "cover", bg: "#f5ba09", ratio: 0.72 },
        { src: "asset/images/hero/print-mockup.webp", fit: "cover", bg: "#6d91a1", ratio: 1.48 },
        { src: "asset/images/hero/julatamo-orange.webp", fit: "cover", bg: "#f04a34", ratio: 1 },
        { src: "asset/images/hero/techwriteable.webp", fit: "contain", bg: "#5c19d8", ratio: 1 },
        { src: "asset/images/hero/letsgive.webp", fit: "contain", bg: "#eee5d4", ratio: 1.34 },
        { src: "asset/images/hero/julatamo-orange.webp", fit: "cover", bg: "#f04a34", ratio: 1 }
    ];
    var images = [];
    var sprites = [];
    var frameId = null;
    var visible = true;
    var width = 0;
    var height = 0;
    var dpr = 1;
    var previousTime = performance.now();
    var previousScroll = window.pageYOffset;
    var previousScrollTime = performance.now();
    var velocityBoost = 0;
    var pointer = { x: 0, y: 0, currentX: 0, currentY: 0 };

    function loadImages() {
        var promises = imageSources.map(function (item) {
            return new Promise(function (resolve) {
                var image = new Image();
                image.decoding = "async";
                image.onload = function () {
                    resolve({ image: image, config: item });
                };
                image.onerror = function () {
                    resolve(null);
                };
                image.src = item.src;
            });
        });

        return Promise.all(promises).then(function (loaded) {
            images = loaded.filter(Boolean);
        });
    }

    function seededSide(index) {
        return index % 2 === 0 ? -1 : 1;
    }

    function buildSprites() {
        var total = width < 640 ? 10 : width < 1000 ? 14 : 18;
        sprites = [];

        for (var index = 0; index < total; index += 1) {
            var side = seededSide(index);
            var lane = index % 3;
            sprites.push({
                asset: images[index % images.length],
                x: side * (0.55 + lane * 0.29 + ((index * 17) % 11) / 100),
                y: -0.72 + ((index * 37) % 145) / 100,
                z: 0.16 + (index / total) * 1.08,
                rotate: side * (-0.035 + ((index * 13) % 8) / 100),
                drift: 0.86 + ((index * 23) % 28) / 100
            });
        }
    }

    function resize() {
        var bounds = canvas.getBoundingClientRect();
        width = Math.max(1, bounds.width);
        height = Math.max(1, bounds.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!images.length) return;
        buildSprites();
        drawFrame(0);
    }

    function resetSprite(sprite, index) {
        var side = seededSide(index + Math.round(performance.now()));
        sprite.x = side * (0.58 + ((index * 31) % 66) / 100);
        sprite.y = -0.74 + ((index * 41 + Math.round(performance.now() / 10)) % 148) / 100;
        sprite.z = 1.22 + ((index * 19) % 18) / 100;
        sprite.rotate = side * (-0.04 + ((index * 11) % 9) / 100);
    }

    function roundedRect(x, y, rectWidth, rectHeight, radius) {
        var r = Math.min(radius, rectWidth / 2, rectHeight / 2);
        context.beginPath();
        context.moveTo(x + r, y);
        context.arcTo(x + rectWidth, y, x + rectWidth, y + rectHeight, r);
        context.arcTo(x + rectWidth, y + rectHeight, x, y + rectHeight, r);
        context.arcTo(x, y + rectHeight, x, y, r);
        context.arcTo(x, y, x + rectWidth, y, r);
        context.closePath();
    }

    function paintImage(asset, x, y, drawWidth, drawHeight) {
        var image = asset.image;
        var config = asset.config;

        context.fillStyle = config.bg;
        context.fillRect(x, y, drawWidth, drawHeight);

        if (config.fit === "cover") {
            var imageRatio = image.naturalWidth / image.naturalHeight;
            var boxRatio = drawWidth / drawHeight;
            var sourceWidth = image.naturalWidth;
            var sourceHeight = image.naturalHeight;
            var sourceX = 0;
            var sourceY = 0;

            if (imageRatio > boxRatio) {
                sourceWidth = image.naturalHeight * boxRatio;
                sourceX = (image.naturalWidth - sourceWidth) / 2;
            } else {
                sourceHeight = image.naturalWidth / boxRatio;
                sourceY = (image.naturalHeight - sourceHeight) / 2;
            }
            context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, drawWidth, drawHeight);
        } else {
            var padding = Math.min(drawWidth, drawHeight) * 0.16;
            var availableWidth = drawWidth - padding * 2;
            var availableHeight = drawHeight - padding * 2;
            var scale = Math.min(availableWidth / image.naturalWidth, availableHeight / image.naturalHeight);
            var containedWidth = image.naturalWidth * scale;
            var containedHeight = image.naturalHeight * scale;
            context.drawImage(image, x + (drawWidth - containedWidth) / 2, y + (drawHeight - containedHeight) / 2, containedWidth, containedHeight);
        }
    }

    function drawSprite(sprite) {
        var depth = 0.24 + sprite.z * 1.55;
        var perspective = 1 / depth;
        var baseSize = Math.min(width, height) * (width < 640 ? 0.105 : 0.12);
        var cardHeight = baseSize * perspective;
        var cardWidth = cardHeight * sprite.asset.config.ratio;
        var centerX = width / 2 + pointer.currentX * 18;
        var centerY = height / 2 + pointer.currentY * 12;
        var screenX = centerX + sprite.x * width * 0.52 * perspective;
        var screenY = centerY + sprite.y * height * 0.48 * perspective;
        var fadeFar = Math.min(1, (1.34 - sprite.z) / 0.28);
        var fadeNear = Math.min(1, (sprite.z - 0.065) / 0.09);
        var alpha = Math.max(0, Math.min(fadeFar, fadeNear)) * 0.9;

        if (cardWidth < 2 || cardHeight < 2 || alpha <= 0) return;

        context.save();
        context.translate(screenX, screenY);
        context.rotate(sprite.rotate);
        context.globalAlpha = alpha;
        context.shadowColor = "rgba(0, 0, 0, 0.48)";
        context.shadowBlur = Math.max(8, 34 * perspective);
        context.shadowOffsetY = Math.max(3, 12 * perspective);
        roundedRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, Math.max(1, 2.5 * perspective));
        context.clip();
        paintImage(sprite.asset, -cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
        context.restore();

        context.save();
        context.translate(screenX, screenY);
        context.rotate(sprite.rotate);
        context.globalAlpha = alpha * 0.45;
        context.strokeStyle = "rgba(255,255,255,.45)";
        context.lineWidth = 0.7;
        context.strokeRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
        context.restore();
    }

    function drawFrame(delta) {
        context.clearRect(0, 0, width, height);

        sprites.sort(function (a, b) {
            return b.z - a.z;
        });

        sprites.forEach(function (sprite, index) {
            if (delta > 0 && !reduceMotion.matches) {
                sprite.z -= delta * (0.000045 + velocityBoost) * sprite.drift;
                if (sprite.z < 0.055) resetSprite(sprite, index);
            }
            drawSprite(sprite);
        });
    }

    function animate(now) {
        if (!visible) {
            frameId = null;
            return;
        }

        var delta = Math.min(now - previousTime, 40);
        previousTime = now;
        pointer.currentX += (pointer.x - pointer.currentX) * 0.045;
        pointer.currentY += (pointer.y - pointer.currentY) * 0.045;
        velocityBoost *= Math.pow(0.91, delta / 16.667);
        drawFrame(delta);
        frameId = window.requestAnimationFrame(animate);
    }

    function recordScroll() {
        var now = performance.now();
        var elapsed = Math.max(16, now - previousScrollTime);
        var amount = window.pageYOffset - previousScroll;
        if (amount > 0 && visible) {
            velocityBoost = Math.min(0.00105, velocityBoost + (amount / elapsed) * 0.00018);
        }
        previousScroll = window.pageYOffset;
        previousScrollTime = now;
    }

    function recordWheel(event) {
        if (event.deltaY > 0 && visible) {
            velocityBoost = Math.min(0.00105, velocityBoost + Math.min(event.deltaY, 160) * 0.0000024);
        }
    }

    function recordPointer(event) {
        pointer.x = event.clientX / window.innerWidth - 0.5;
        pointer.y = event.clientY / window.innerHeight - 0.5;
    }

    function setMotion() {
        if (frameId !== null) {
            window.cancelAnimationFrame(frameId);
            frameId = null;
        }
        drawFrame(0);
        if (!reduceMotion.matches && visible) {
            previousTime = performance.now();
            frameId = window.requestAnimationFrame(animate);
        }
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", recordScroll, { passive: true });
    window.addEventListener("wheel", recordWheel, { passive: true });
    window.addEventListener("pointermove", recordPointer, { passive: true });

    if (typeof reduceMotion.addEventListener === "function") {
        reduceMotion.addEventListener("change", setMotion);
    }

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            setMotion();
        }, { rootMargin: "100px 0px" }).observe(hero);
    }

    loadImages().then(function () {
        if (!images.length) return;
        resize();
        setMotion();
    });
})();
