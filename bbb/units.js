'use strict';

// Live bricks and extra balls, kept up to date as they are created/destroyed.
// Every moving ball checks these short lists each step. (Crafty's own onHit
// runs one spatial search per target type per ball, and each search also
// returns every other ball nearby: with 100+ balls stacked on the launch spot
// that was quadratic and the game dropped into slow motion.)
var liveBricks = [], liveExtraBalls = [];

function removeFromList(list, item) {
	var i = list.indexOf(item);
	if (i !== -1) list.splice(i, 1);
}

function boxesOverlap(a, b) {
	return a._x < b._x + b._w && a._x + a._w > b._x && a._y < b._y + b._h && a._y + a._h > b._y;
}

// Brick colour per strength: bricks are recoloured on every single hit.
var brickColors = {};
function brickColor(level) {
	if (!brickColors[level])
		brickColors[level] = level < 10 ? "white" : Crafty("Global").get(0).chromaRange(Math.min(1, Math.log2(level/10)/6)).toString();
	return brickColors[level];
}

Crafty.c("Brick", {
	init : function() {
		this.addComponent("2D, DOM, Color, Tween");
		this.w = Crafty("Global").get(0).brickSize;
        this.h = Crafty("Global").get(0).brickSize;
        this.caption = Crafty.e("2D, DOM, Color, Text, Tween")
		                     .attr({ x: this.x, y: this.y + Crafty("Global").get(0).basicSize * 3, w : this.w })
		                     .textAlign('center')
		                     .textColor('#000000')
		                     .textFont({ size: (7*this.w/12)+'px',
								         family: 'Arial',
								         weight: 'bold'}).text('');
		this.strength = 1;
		this.col = 0;
		this.rowsDown = 0;
		liveBricks.push(this);
	},
	initLevel : function(level) {
		this.setLevel(level);
		Crafty.trigger("AddBrickStrength", this.strength);
		return this;
	},
	setLevel : function(level) {
		this.color(brickColor(level));
		this.caption.text(level);
		this.strength = level;
		return this;
	},
	place : function(i) {
		this.col = i;
		this.rowsDown = 0;
		this.x = Crafty("Global").get(0).brickWithGap * i;
		this.y = Crafty("Global").get(0).roofY + Crafty("Global").get(0).brickWithGap + Crafty("Global").get(0).gapSize;
		this.caption.x = this.x;
		this.caption.y = this.y + Crafty("Global").get(0).basicSize * 2;
		return this;
	},
	down : function() {
		var diff = {y : this.y + Crafty("Global").get(0).brickWithGap};
		var diff_caption = {y : this.caption.y + Crafty("Global").get(0).brickWithGap};
		this.tween(diff, Crafty("Global").get(0).tweenDuration);
		this.caption.tween(diff_caption, Crafty("Global").get(0).tweenDuration);
		this.rowsDown++;
		// Checked synchronously against the computed target position (not a
		// TweenEnd callback): if the tween gets interrupted/re-issued before
		// it finishes (e.g. back-to-back NextLevel rounds), a deferred check
		// never fires and a brick can slide past the floor unnoticed.
		if (diff.y + Crafty("Global").get(0).brickWithGap + Crafty("Global").get(0).gapSize >= Crafty("Floor").get(0).y) {
			Crafty.trigger("GameOver");
		}
	},
	// Instantly jumps `n` rows down with no tween/animation and no floor
	// check — used only to reconstruct a saved position on load, not during
	// normal play.
	skipDown : function(n) {
		var step = Crafty("Global").get(0).brickWithGap;
		this.y += step * n;
		this.caption.y += step * n;
		this.rowsDown += n;
		return this;
	},
	damage : function() {
		this.strength--;
		Crafty.trigger("RemoveBrickStrength");
		if (this.strength === 0) this.destroy();
		else { Crafty.trigger("PlaySound", "kick"); this.setLevel(this.strength); }
	},
	remove : function() {
		removeFromList(liveBricks, this);
		Crafty.trigger("PlaySound", "bubble");
		this.caption.destroy();
	}
});

Crafty.c("Ball", {
	init : function() {
		this.addComponent("2D, Canvas, ball_sprite, Motion, Tween");
		this.w = Crafty("Global").get(0).ballSize;
		this.h = Crafty("Global").get(0).ballSize;
		this.direction = 45;
		this.state = "init";
		this.speed = Crafty("Global").get(0).basicSpeed;

		// Field edges never move, so look them up once
		var roof = Crafty("Roof").get(0);
		this.roofBottom = roof.y + roof.h;
		this.floorTop = Crafty("Floor").get(0).y;
		this.rightEdge = Crafty("RightWall").get(0).x;

		// Bound after the Motion component's own step, so it sees this step's position
		this.bind("EnterFrame", this.checkCollisions);
	},
	// Walls, floor, bricks and extra balls in one pass; resting balls cost nothing
	checkCollisions : function() {
		if (this.state != "moving") return;
		var i, hits = null;

		if (this._x < 0 && this._vx < 0) this.changeDirection(180 - this.direction);
		else if (this._x + this._w > this.rightEdge && this._vx > 0) this.changeDirection(180 - this.direction);
		if (this._y < this.roofBottom && this._vy < 0) this.changeDirection(-this.direction);
		if (this._y + this._h > this.floorTop) { this.stop(); return; }

		for (i = 0; i < liveBricks.length; i++)
			if (boxesOverlap(this, liveBricks[i])) (hits = hits || []).push(liveBricks[i]);
		if (hits) this.hitBrick(hits);

		for (i = 0; i < liveExtraBalls.length; i++)
			if (boxesOverlap(this, liveExtraBalls[i])) liveExtraBalls[i].picked();
	},
	place : function(x, y) {
		this.x = x;
		this.y = y;
	},
	changeDirection : function(dir) {
		this.direction = dir;
		this.moving();
	},
	moving : function() {
		this.state = "moving";
		this.vx = 0;
		this.vy = 0;
		this.vx -= this.speed * Math.cos(Math.PI * this.direction / 180);
		this.vy -= this.speed * Math.sin(Math.PI * this.direction / 180);
	},
	stop : function() {
		this.state = "stop";
		this.resetMotion();
		if (this.x <= Crafty("LeftWall").get(0).x) 
			this.x = Crafty("LeftWall").get(0).x + Crafty("Global").get(0).basicSize; 
	    if (this.x + this.w >= Crafty("RightWall").get(0).x) 
	    	this.x = Crafty("RightWall").get(0).x - this.w - Crafty("Global").get(0).basicSize;
		this.speed = Crafty("Global").get(0).basicSpeed;
		this.direction = 45;
		Crafty.trigger("NextPlace", this);
		Crafty.trigger("BallStop");		
	},
	hitBrick : function(bricks) {
		var flipX = 0, flipY = 0;
		for (var i = 0; i < bricks.length; i++) {
			var brick = bricks[i];
			var prevY = this.y - this.dy;
			var prevX = this.x - this.dx;
			if (prevY + this.h <= brick.y || prevY >= brick.y + brick.h) {
				flipY++;
			} else if (prevX + this.w <= brick.x || prevX >= brick.x + brick.w) {
				flipX++;
			} else {
				// Corner/gap ambiguity: the axis with smaller penetration depth is the one entered first
				var penY = Math.abs(this.dy) < 0.001 ? Infinity : (this.dy > 0 ? (this.y + this.h) - brick.y : brick.y + brick.h - this.y);
				var penX = Math.abs(this.dx) < 0.001 ? Infinity : (this.dx > 0 ? (this.x + this.w) - brick.x : brick.x + brick.w - this.x);
				if (penY <= penX) flipY++; else flipX++;
			}
			brick.damage();
		}
		if (flipY >= flipX) this.changeDirection(-this.direction);
		else this.changeDirection(180 - this.direction);
	},
	faster : function() {
		if (this.state != "moving") return;
		this.speed = Crafty("Global").get(0).basicSpeed * 2;
		this.moving();
	},
	slower : function() {
		if (this.state != "moving") return;
		this.speed = Crafty("Global").get(0).basicSpeed;
		this.moving();
	}
});

Crafty.c("ExtraBall", {
	init : function() {
		this.addComponent("2D, Canvas, ball_sprite, Tween, Motion");
		this.w = Crafty("Global").get(0).ballSize;
		this.h = Crafty("Global").get(0).ballSize;
		this.floorTop = Crafty("Floor").get(0).y;
		this.bind("EnterFrame", function() { if (this.isPicked && this._y + this._h > this.floorTop) this.picked_end(); });
		this.isPicked = false;
		this.col = 0;
		this.rowsDown = 0;
		liveExtraBalls.push(this);
	},
	picked : function() {
		if (this.isPicked) return;
		this.isPicked = true;
		this.ax = 0;
		this.ay += Crafty("Global").get(0).basicSpeed * 3;
		Crafty.trigger("AddBall");
		Crafty.trigger("PlaySound", "pick");
	},
	place : function(i) {
		this.col = i;
		this.rowsDown = 0;
		this.x = Crafty("Global").get(0).brickWithGap * i + Crafty("Global").get(0).brickSize / 2 - this.w / 2;
		this.y = Crafty("Global").get(0).roofY + Crafty("Global").get(0).gapSize + Crafty("Global").get(0).brickWithGap + Crafty("Global").get(0).brickSize / 2 - this.h / 2;
		return this;
	},
	down : function() {
		var diff = {y : this.y + Crafty("Global").get(0).brickWithGap};
		this.tween(diff, Crafty("Global").get(0).tweenDuration);
		this.rowsDown++;
		if (diff.y + Crafty("Global").get(0).brickWithGap + Crafty("Global").get(0).gapSize >= Crafty("Floor").get(0).y)
			this.picked();
	},
	// Instantly jumps `n` rows down with no tween/animation and no
	// auto-pickup check — used only to reconstruct a saved position on load.
	skipDown : function(n) {
		this.y += Crafty("Global").get(0).brickWithGap * n;
		this.rowsDown += n;
		return this;
	},
	picked_end : function() {
		var plusText = Crafty.e("2D, DOM, Text").attr({ x : this.x, y : Crafty("Floor").get(0).y + Crafty("Global").get(0).ballSize})
		.textFont({ size: (Crafty("Global").get(0).ballSize * 1.5)+'px'}).text("+1");
		setTimeout(function() {plusText.destroy();}, 300);
		this.destroy();
	},
	remove : function() {
		removeFromList(liveExtraBalls, this);
	}
});

Crafty.c("Line", {
	init : function() {
		this.addComponent("2D, Canvas, Color");
		this.color('#FFFFFF');
	}
});

Crafty.c("BorderLine", {
	init : function() {
		this.addComponent("Line");
		this.w = Crafty.viewport.width;
		this.h = Crafty("Global").get(0).basicSize
		this.x = 0;
	}
});

Crafty.c("Roof", {
	init : function() {
		this.addComponent("BorderLine");
		this.y = Crafty("Global").get(0).roofY;
	}
});

Crafty.c("Floor", {
	init : function() {
		this.addComponent("BorderLine");
		this.y = Crafty("Global").get(0).floorY;
	}
});

Crafty.c("Direction", {
	init : function() {
		this.addComponent("2D");
		var ball = Crafty("Ball").get(0);
		this.x = ball.x + ball.w / 2;
		this.y = ball.y + ball.h / 2;
		this._aimRotation = 270;
		this._displayRotation = 270;
		this._dashes = [];
		this._rebuild();
		// Smooth the *drawn* line toward the target rotation once per frame,
		// instead of rebuilding it synchronously on every raw touchmove —
		// touch input on mobile can be noisy/high-frequency, and rebuilding
		// 1:1 with each raw sample makes the line visibly shake.
		this._onEnterFrame = this._smoothStep.bind(this);
		Crafty.bind("EnterFrame", this._onEnterFrame);
	},
	remove : function() {
		this._clearDashes();
		Crafty.unbind("EnterFrame", this._onEnterFrame);
	},
	getRotation : function() {
		return this._aimRotation;
	},
	setRotation : function(r) {
		this._aimRotation = r;
		// Rebuilding happens in _smoothStep, not here — see the comment above.
	},
	_smoothStep : function() {
		var diff = this._aimRotation - this._displayRotation;
		if (Math.abs(diff) < 0.05) {
			if (this._displayRotation !== this._aimRotation) {
				this._displayRotation = this._aimRotation;
				this._rebuild();
			}
			return;
		}
		this._displayRotation += diff * 0.35;
		this._rebuild();
	},
	_clearDashes : function() {
		for (var i = 0; i < this._dashes.length; i++) this._dashes[i].destroy();
		this._dashes = [];
	},
	_rebuild : function() {
		this._clearDashes();
		var direction = this._displayRotation - 180;
		var dx = -Math.cos(Math.PI * direction / 180);
		var dy = -Math.sin(Math.PI * direction / 180);
		var segments = this._computeSegments(this.x, this.y, dx, dy);
		this._drawDashes(segments);
	},
	_computeSegments : function(x, y, dx, dy) {
		var MAX_BOUNCES = 2;
		var MAX_LEN = (Crafty.viewport.width + Crafty.viewport.height) * 2;
		var EPS = 0.5;
		var ball = Crafty("Ball").get(0);
		var r = ball.w / 2;
		var leftX = Crafty("LeftWall").get(0).x + r;
		var rightX = Crafty("RightWall").get(0).x - r;
		var roofY = Crafty("Roof").get(0).y + Crafty("Roof").get(0).h + r;
		var floorY = Crafty("Floor").get(0).y - r;
		var bricks = Crafty("Brick").get();
		var segments = [];
		var totalLen = 0;
		for (var i = 0; i <= MAX_BOUNCES && totalLen < MAX_LEN; i++) {
			var tBest = Infinity, hit = null, t;
			if (dx < 0) { t = (leftX - x) / dx; if (t > EPS && t < tBest) { tBest = t; hit = "L"; } }
			else if (dx > 0) { t = (rightX - x) / dx; if (t > EPS && t < tBest) { tBest = t; hit = "R"; } }
			if (dy < 0) { t = (roofY - y) / dy; if (t > EPS && t < tBest) { tBest = t; hit = "T"; } }
			else if (dy > 0) { t = (floorY - y) / dy; if (t > EPS && t < tBest) { tBest = t; hit = "B"; } }
			var dxSafe = dx === 0 ? 1e-9 : dx;
			var dySafe = dy === 0 ? 1e-9 : dy;
			for (var b = 0; b < bricks.length; b++) {
				var brk = bricks[b];
				var bxMin = brk.x - r, bxMax = brk.x + brk.w + r;
				var byMin = brk.y - r, byMax = brk.y + brk.h + r;
				var tx1 = (bxMin - x) / dxSafe, tx2 = (bxMax - x) / dxSafe;
				var ty1 = (byMin - y) / dySafe, ty2 = (byMax - y) / dySafe;
				var txMin = Math.min(tx1, tx2), txMax = Math.max(tx1, tx2);
				var tyMin = Math.min(ty1, ty2), tyMax = Math.max(ty1, ty2);
				var tEnter = Math.max(txMin, tyMin), tExit = Math.min(txMax, tyMax);
				if (tEnter > tExit || tExit < EPS || tEnter < EPS) continue;
				if (tEnter >= tBest) continue;
				tBest = tEnter;
				hit = txMin > tyMin ? "BX" : "BY";
			}
			if (tBest === Infinity) break;
			var endX = x + dx * tBest;
			var endY = y + dy * tBest;
			segments.push([x, y, endX, endY]);
			totalLen += tBest;
			if (hit === "B") break;
			if (hit === "L" || hit === "R" || hit === "BX") dx = -dx;
			if (hit === "T" || hit === "BY") dy = -dy;
			x = endX + dx * EPS;
			y = endY + dy * EPS;
		}
		return segments;
	},
	_drawDashes : function(segments) {
		var basic = Crafty("Global").get(0).basicSize;
		var dashLen = Math.max(4, basic * 2);
		var gapLen = Math.max(3, basic);
		var thickness = Math.max(1, basic / 2);
		for (var s = 0; s < segments.length; s++) {
			var seg = segments[s];
			var sx = seg[0], sy = seg[1], ex = seg[2], ey = seg[3];
			var segDx = ex - sx, segDy = ey - sy;
			var segLen = Math.sqrt(segDx * segDx + segDy * segDy);
			if (segLen < 1) continue;
			var ndx = segDx / segLen, ndy = segDy / segLen;
			var angleDeg = Math.atan2(segDy, segDx) * 180 / Math.PI;
			for (var pos = 0; pos < segLen; pos += dashLen + gapLen) {
				var dashThisLen = Math.min(dashLen, segLen - pos);
				if (dashThisLen < 1) break;
				var dash = Crafty.e("Line")
					.attr({ x: sx + ndx * pos, y: sy + ndy * pos - thickness / 2, w: dashThisLen, h: thickness });
				dash.origin(0, thickness / 2);
				dash.rotation = angleDeg;
				this._dashes.push(dash);
			}
		}
	}
});

Crafty.c("LeftWall", {
	init : function() {
		this.addComponent("2D, Canvas, Color");
		this.x = 0;
		this.y = 0;
		this.h = Crafty.viewport.height;
		this.w = 0;
		this.color('#FFFFFF');
	}
});

Crafty.c("RightWall", {
	init : function() {
		this.addComponent("2D, Canvas, Color");
		this.x = Crafty.viewport.width;
		this.y = 0;
		this.h = Crafty.viewport.height;
		this.w = 0;
		this.color('#FFFFFF');
	}
});

Crafty.c("Background", {
	init : function() { 
		this.addComponent("2D, DOM, Color");
		this.x = 0;
		this.y = 0;
		this.z = 1;
		this.w = Crafty.viewport.width;
		this.h = Crafty.viewport.height;
		this.color(100, 100, 100, 0.6);
		this.title = Crafty.e("2D, DOM, Color, Text")
		             .attr({ x : 0, 
						     y : Crafty("Roof").get(0).y + Crafty("Global").get(0).basicSize * 40, 
						     z : 2,
						     w : Crafty.viewport.width})
				     .color('#FFFFFF')
				     .textFont({ size : (Crafty("Global").get(0).basicSize * 10)+'px', weight : 'bold'})
				     .textAlign('center')
				     .text("TITLE");
		this.buttons = [];
	},
	setTitle : function(title) {
		this.title.text(title);
		return this;
	},
	remove : function() {
		this.title.destroy();
		this.buttons.forEach(function(button) {button.destroy();});
	},
	addButton : function(button_id, onclick, x, y) {
		var new_button = Crafty.e("2D, DOM, Mouse, "+button_id)
		                 .attr({ x : x, 
							     y : y, 
							     z : 3,
							     w : Crafty("Global").get(0).basicSize * 18, 
							     h : Crafty("Global").get(0).basicSize * 18 }).bind("Click", onclick);
		this.buttons.push(new_button);
	}
	
});


