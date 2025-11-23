function getProducts() {
	var raw = localStorage.getItem('products');
	if (!raw) {
		var sample = [
			{ id: new Date().getTime(), name: 'Sample Product', price: 9.99, image: '', description: 'A sample product to get started.', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
		];
		localStorage.setItem('products', JSON.stringify(sample));
		return sample;
	}
	try {
		return JSON.parse(raw) || [];
	} catch (e) {
		return [];
	}
}

function saveProducts(products) {
	localStorage.setItem('products', JSON.stringify(products));
}

function escapeHtml(str) {
	return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function createProductCard(product, options) {
	options = options || {};
	var el = document.createElement('article');
	el.className = 'card product-card fade-in';

	var img = document.createElement('div');
	img.className = 'product-image';
	if (product.image) {
		var i = document.createElement('img');
		i.src = product.image;
		i.alt = product.name;
		img.appendChild(i);
	} else {
		img.textContent = 'No image';
	}

	var content = document.createElement('div');
	content.className = 'product-content';
	var nameHtml = escapeHtml(product.name);
	var priceStr = Number(product.price).toFixed(2);
	var descHtml = escapeHtml(product.description || '');
	content.innerHTML = '<h3>' + nameHtml + '</h3><p class="price">$' + priceStr + '</p><p class="desc">' + descHtml + '</p>';

	el.appendChild(img);
	el.appendChild(content);

	if (options.isAdmin) {
		var controls = document.createElement('div');
		controls.className = 'product-controls';
		var del = document.createElement('button');
		del.textContent = 'Delete';
		del.className = 'btn-delete';
		(function(id){
			del.addEventListener('click', function(){
				if (!confirm('Delete this product?')) return;
				deleteProduct(id);
			});
		}(product.id));
		controls.appendChild(del);
		el.appendChild(controls);
	}

	if (!options.isAdmin) {
		var overlay = document.createElement('div');
		overlay.className = 'card-overlay';
		var btnView = document.createElement('button');
		btnView.className = 'overlay-btn ghost';
		btnView.textContent = 'View';
		var btnAdd = document.createElement('button');
		btnAdd.className = 'overlay-btn primary';
		btnAdd.textContent = 'Add to Cart';
		overlay.appendChild(btnView);
		overlay.appendChild(btnAdd);
		el.appendChild(overlay);


		(function(p){
			btnView.addEventListener('click', function(e){
				e.stopPropagation();
				showQuickView(p);
			});
			btnAdd.addEventListener('click', function(e){
				e.stopPropagation();
				addToCart(p.id, 1);
				showToast('success', 'Added to cart');
			});
		}(product));
	}


	setTimeout(function(){
		try { el.className = el.className.replace(/\bfade-in\b/,'').trim(); } catch(e) {}
	}, 500);

	return el;
}

function getCart() {
	var raw = localStorage.getItem('cart');
	if (!raw) return [];
	try { return JSON.parse(raw) || []; } catch(e) { return []; }
}
function saveCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); updateCartCount(); }
function updateCartCount() {
	var c = getCart();
	var total = 0;
	for (var i=0;i<c.length;i++) total += (c[i].quantity||0);
	var el = document.getElementById('cart-count'); if (el) el.textContent = total;
}

function addToCart(productId, qty) {
	qty = qty || 1;
	var products = getProducts();
	var prod = null;
	for (var i=0;i<products.length;i++){ if (products[i].id === productId){ prod = products[i]; break; } }
	if (!prod) { showToast('warn','Product not found'); return; }
	var cart = getCart();
	var found = false;
	for (var j=0;j<cart.length;j++){
		if (cart[j].id === productId) { cart[j].quantity += qty; cart[j].updatedAt = new Date().toISOString(); found = true; break; }
	}
	if (!found) {
		cart.push({ id: prod.id, name: prod.name, price: prod.price, image: prod.image, quantity: qty, createdAt: new Date().toISOString() });
	}
	saveCart(cart);
	renderCartDrawer();
}

function removeFromCart(productId) {
	var cart = getCart().filter(function(i){ return i.id !== productId; });
	saveCart(cart); renderCartDrawer();
}

function changeQty(productId, delta){
	var cart = getCart();
	for (var i=0;i<cart.length;i++){ if (cart[i].id===productId){ cart[i].quantity = Math.max(0, (cart[i].quantity||0)+delta); if (cart[i].quantity===0){ cart.splice(i,1); } break; } }
	saveCart(cart); renderCartDrawer();
}

function cartTotal() {
	var cart = getCart();
	var total = 0;
	for (var i=0;i<cart.length;i++) {
		var p = Number(cart[i].price) || 0;
		var q = Number(cart[i].quantity) || 0;
		total += (p * q);
	}
	return total;
}

function renderCartDrawer(){
	var existing = document.querySelector('.cart-drawer');
	if (!existing) {
		existing = document.createElement('div'); existing.className = 'cart-drawer'; document.body.appendChild(existing);
	}
	var html = '';
	html += '<div class="cart-head"><strong>Your Cart</strong><button id="cart-close" class="btn ghost">Close</button></div>';
	html += '<div class="cart-body">';
	var cart = getCart();
	if (!cart || cart.length===0) html += '<div class="muted">Cart is empty</div>';
	for (var i=0;i<cart.length;i++){
		var it = cart[i];
		html += '<div class="cart-item">';
		html += (it.image?'<img src="'+escapeHtml(it.image)+'">':'<div style="width:64px;height:64px;border-radius:6px;background:#eee"></div>');
		html += '<div class="meta"><h4>'+escapeHtml(it.name)+'</h4><div class="qty">Qty: '+(it.quantity||0)+' &nbsp; • &nbsp; $'+(it.price.toFixed?it.price.toFixed(2):Number(it.price).toFixed(2))+'</div></div>';
		html += '<div class="controls">';
		html += '<button class="btn ghost cart-minus" data-id="'+it.id+'">-</button>';
		html += '<button class="btn ghost cart-plus" data-id="'+it.id+'">+</button>';
		html += '<button class="btn ghost cart-remove" data-id="'+it.id+'">Remove</button>';
		html += '</div>';
		html += '</div>';
	}
	html += '</div>';
	var totalNum = cartTotal();
	if (isNaN(totalNum)) totalNum = 0;
	html += '<div class="cart-foot"><div class="cart-total">Total: $'+(Number(totalNum) || 0).toFixed(2)+'</div><div class="cart-actions"><button id="cart-clear" class="btn ghost">Clear</button><button id="cart-checkout" class="btn primary">Checkout</button></div></div>';
	existing.innerHTML = html;
	existing.className = 'cart-drawer open';
	updateCartCount();

	var closeBtn = document.getElementById('cart-close'); if (closeBtn) closeBtn.addEventListener('click', function(){ existing.className = 'cart-drawer'; });
	var clearBtn = document.getElementById('cart-clear'); if (clearBtn) clearBtn.addEventListener('click', function(){ if (!confirm('Clear cart?')) return; saveCart([]); renderCartDrawer(); });
	var checkoutBtn = document.getElementById('cart-checkout'); if (checkoutBtn) checkoutBtn.addEventListener('click', function(){
		var current = getCart();
		if (!current || current.length === 0) { showToast('warn','Cart is empty'); return; }
		showBillModal(current);
	});
	var pluses = document.querySelectorAll('.cart-plus'); for (var k=0;k<pluses.length;k++){ (function(btn){ btn.addEventListener('click', function(){ var id = parseInt(btn.getAttribute('data-id'),10); changeQty(id,1); }); })(pluses[k]); }
	var mins = document.querySelectorAll('.cart-minus'); for (var k2=0;k2<mins.length;k2++){ (function(btn){ btn.addEventListener('click', function(){ var id = parseInt(btn.getAttribute('data-id'),10); changeQty(id,-1); }); })(mins[k2]); }
	var removes = document.querySelectorAll('.cart-remove'); for (var k3=0;k3<removes.length;k3++){ (function(btn){ btn.addEventListener('click', function(){ var id = parseInt(btn.getAttribute('data-id'),10); if (!confirm('Remove item?')) return; removeFromCart(id); }); })(removes[k3]); }
}

function toggleCartDrawer(){ var d = document.querySelector('.cart-drawer'); if (!d || d.className.indexOf('open')===-1) renderCartDrawer(); else d.className = 'cart-drawer'; }

function showQuickView(product){
	var existing = document.querySelector('.quickview-backdrop');
	if (existing) try{ document.body.removeChild(existing); } catch(e){}
	var wrap = document.createElement('div'); wrap.className = 'quickview-backdrop';
	var box = document.createElement('div'); box.className = 'quickview';
	var imgWrap = document.createElement('div'); imgWrap.className = 'img';
	if (product.image){ var im = document.createElement('img'); im.src = product.image; imgWrap.appendChild(im); } else { imgWrap.innerHTML = '<div style="width:100%;height:240px;background:#f3f3f6;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#999">No image</div>'; }
	var info = document.createElement('div'); info.className = 'info';
	var title = document.createElement('h3'); title.textContent = product.name; var p = document.createElement('p'); p.textContent = product.description || '';
	var price = document.createElement('div'); price.className = 'muted'; price.textContent = '$' + (Number(product.price).toFixed(2));
	var actions = document.createElement('div'); actions.style.marginTop = '12px';
	var add = document.createElement('button'); add.className='btn primary'; add.textContent='Add to Cart';
	var close = document.createElement('button'); close.className='btn ghost'; close.textContent='Close';
	actions.appendChild(add); actions.appendChild(close);
	info.appendChild(title); info.appendChild(price); info.appendChild(p); info.appendChild(actions);
	box.appendChild(imgWrap); box.appendChild(info); wrap.appendChild(box); document.body.appendChild(wrap);
	add.addEventListener('click', function(){ addToCart(product.id,1); showToast('success','Added to cart'); try{ document.body.removeChild(wrap);}catch(e){} });
	close.addEventListener('click', function(){ try{ document.body.removeChild(wrap);}catch(e){} });
	wrap.addEventListener('click', function(ev){ if (ev.target === wrap) try{ document.body.removeChild(wrap);}catch(e){} });
}

function showBillModal(cartItems){
	try { var old = document.querySelector('.bill-backdrop'); if (old) document.body.removeChild(old); } catch(e){}
	var wrap = document.createElement('div'); wrap.className = 'bill-backdrop';
	var box = document.createElement('div'); box.className = 'quickview';
	box.style.maxWidth = '720px';
	box.style.width = '94%';
	var html = '';
	html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>Order Summary</strong><div class="muted">'+(new Date().toLocaleString())+'</div></div>';
	html += '<div style="max-height:60vh;overflow:auto;margin-bottom:12px">';
	html += '<table style="width:100%;border-collapse:collapse">';
	html += '<thead><tr><th style="text-align:left;padding:8px;border-bottom:1px solid #eee">Product</th><th style="padding:8px;border-bottom:1px solid #eee">Qty</th><th style="padding:8px;border-bottom:1px solid #eee">Price</th><th style="padding:8px;border-bottom:1px solid #eee">Subtotal</th></tr></thead>';
	html += '<tbody>';
	for (var i=0;i<cartItems.length;i++){
		var it = cartItems[i];
		var subtotal = (Number(it.price) || 0) * (Number(it.quantity) || 0);
		html += '<tr>';
		html += '<td style="padding:8px;border-bottom:1px solid #f6f6f8">'+escapeHtml(it.name)+'</td>';
		html += '<td style="padding:8px;border-bottom:1px solid #f6f6f8">'+(it.quantity||0)+'</td>';
		html += '<td style="padding:8px;border-bottom:1px solid #f6f6f8">$'+(Number(it.price).toFixed?Number(it.price).toFixed(2):Number(it.price)+'</td>');
		html += '<td style="padding:8px;border-bottom:1px solid #f6f6f8">$'+subtotal.toFixed(2)+'</td>';
		html += '</tr>';
	}
	html += '</tbody></table></div>';
	var total = 0; for (var j=0;j<cartItems.length;j++) total += (Number(cartItems[j].price) || 0) * (Number(cartItems[j].quantity) || 0);
	html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong>Total</strong><strong>$'+(Number(total)||0).toFixed(2)+'</strong></div>';
	html += '<div style="display:flex;gap:8px">';
	html += '<button id="bill-print" class="btn primary">Print Bill</button>';
	html += '<button id="bill-confirm" class="btn ghost">Confirm Purchase</button>';
	html += '<button id="bill-close" class="btn ghost">Close</button>';
	html += '</div>';
	box.innerHTML = html; wrap.appendChild(box); document.body.appendChild(wrap);

	var close = document.getElementById('bill-close'); if (close) close.addEventListener('click', function(){ try{ document.body.removeChild(wrap); } catch(e){} });
	var printBtn = document.getElementById('bill-print'); if (printBtn) printBtn.addEventListener('click', function(){
		var win = window.open('', '_blank');
		var doc = win.document.open();
		doc.write('<html><head><title>Bill</title><style>body{font-family:Segoe UI, Roboto, Arial, sans-serif;padding:20px}table{width:100%;border-collapse:collapse}th,td{padding:8px;border:1px solid #eee}</style></head><body>');
		doc.write(box.innerHTML);
		doc.write('</body></html>');
		doc.close();
		win.focus();
		win.print();
	});
	var confirmBtn = document.getElementById('bill-confirm'); if (confirmBtn) confirmBtn.addEventListener('click', function(){
		saveCart([]);
		renderCartDrawer();
		showToast('success','Purchase confirmed');
		try{ document.body.removeChild(wrap); } catch(e){}
	});
	wrap.addEventListener('click', function(ev){ if (ev.target === wrap) try{ document.body.removeChild(wrap);}catch(e){} });
}

function renderShop() {
	var list = document.getElementById('product-list');
	if (!list) return;
	list.innerHTML = '';
	var products = getProducts();
	if (!products || products.length === 0) {
		list.textContent = 'No products available.';
		return;
	}
	for (var i = 0; i < products.length; i++) {
		list.appendChild(createProductCard(products[i], { isAdmin: false }));
	}
}

function renderAdmin() {
	var list = document.getElementById('admin-product-list');
	if (!list) return;
	list.innerHTML = '';
	var products = getProducts();
	if (!products || products.length === 0) {
		list.textContent = 'No products yet.';
		return;
	}
	for (var i = 0; i < products.length; i++) {
		list.appendChild(createProductCard(products[i], { isAdmin: true }));
	}
}

function showToast(type, message, timeout) {
	timeout = timeout || 3000;
	var wrap = document.querySelector('.toast-wrap');
	if (!wrap) {
		wrap = document.createElement('div');
		wrap.className = 'toast-wrap';
		document.body.appendChild(wrap);
	}
	var t = document.createElement('div');
	t.className = 'toast ' + (type || 'info');
	t.textContent = message;
	wrap.appendChild(t);
	setTimeout(function(){
		try { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; } catch(e){}
	}, timeout - 300);
	setTimeout(function(){ try { wrap.removeChild(t); } catch(e){} }, timeout);
}

function addProductFromForm(e) {
	if (e && e.preventDefault) e.preventDefault();
	var name = document.getElementById('p-name').value.trim();
	var price = parseFloat(document.getElementById('p-price').value);
	var image = document.getElementById('p-image').value.trim();
	var desc = document.getElementById('p-desc').value.trim();
	if (!name || isNaN(price)) {
		alert('Please provide a valid name and price.');
		return;
	}
	var products = getProducts();
	var now = new Date().toISOString();
	var newP = { id: new Date().getTime(), name: name, price: price, image: image, description: desc, createdAt: now, updatedAt: now };
	products.unshift(newP);
	saveProducts(products);
	renderAdmin();
	showToast('success', 'Product added');
	var form = document.getElementById('add-product-form');
	if (form) form.reset();
}

function deleteProduct(id) {
	var products = getProducts().filter(function(p){ return p.id !== id; });
	saveProducts(products);
	renderAdmin();
	renderShop();
	showToast('warn', 'Product deleted');
}

function bulkAddSamples(count, replaceExisting) {
	count = count || 40;
	replaceExisting = !!replaceExisting;
	var samples = [];
	var now = new Date().toISOString();
	for (var i = 0; i < count; i++) {
		var id = new Date().getTime() + Math.floor(Math.random() * 1000000) + i;
		var name = 'Sample Product ' + (i + 1);
		var price = (Math.random() * 90 + 5).toFixed(2);
		var image = '';
		var description = 'Auto-generated sample product #' + (i + 1);
		samples.push({ id: id, name: name, price: Number(price), image: image, description: description, createdAt: now, updatedAt: now });
	}
	if (replaceExisting) {
		saveProducts(samples);
	} else {
		var existing = getProducts();
		var merged = samples.concat(existing);
		saveProducts(merged);
	}
	renderAdmin();
	renderShop();
	showToast('info', count + ' sample products added');
}

function isAdminAuthed() {
	return sessionStorage.getItem('adminAuthed') === 'true';
}

function showAdminAuthIfNeeded(cb) {
	cb = cb || function(){};
	if (isAdminAuthed()) { cb(); return; }

	var existing = document.querySelector('.auth-backdrop');
	if (existing) try{ document.body.removeChild(existing); } catch(e){}
	var wrap = document.createElement('div'); wrap.className = 'auth-backdrop';
	var box = document.createElement('div'); box.className = 'auth-box';

	var stored = localStorage.getItem('adminPassword');
	if (!stored) {
		box.innerHTML = '<h3>Set Admin Password</h3><div class="field"><input type="password" id="admin-pass" placeholder="Enter new password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px"></div><div class="field"><input type="password" id="admin-pass2" placeholder="Confirm password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px"></div><div class="auth-actions"><button id="admin-set" class="btn primary">Set Password</button><button id="admin-cancel" class="btn ghost">Cancel</button></div><div id="admin-msg" style="margin-top:8px;color:#c0392b"></div>';
		wrap.appendChild(box); document.body.appendChild(wrap);
		document.getElementById('admin-cancel').addEventListener('click', function(){ try{ document.body.removeChild(wrap); } catch(e){} });
		document.getElementById('admin-set').addEventListener('click', function(){
			var p1 = document.getElementById('admin-pass').value || '';
			var p2 = document.getElementById('admin-pass2').value || '';
			var msg = document.getElementById('admin-msg');
			if (!p1 || p1.length < 4) { if (msg) msg.textContent = 'Password must be at least 4 characters'; return; }
			if (p1 !== p2) { if (msg) msg.textContent = 'Passwords do not match'; return; }
			localStorage.setItem('adminPassword', p1);
			sessionStorage.setItem('adminAuthed','true');
			try{ document.body.removeChild(wrap); } catch(e){}
			showToast('success','Password set — you are signed in');
			cb();
		});
		return;
	}

	box.innerHTML = '<h3>Admin Login</h3><div class="field"><input type="password" id="admin-pass" placeholder="Enter admin password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px"></div><div class="auth-actions"><button id="admin-login" class="btn primary">Login</button></div><div id="admin-msg" style="margin-top:8px;color:#c0392b"></div>';
	wrap.appendChild(box); document.body.appendChild(wrap);
	document.getElementById('admin-login').addEventListener('click', function(){
		var p = document.getElementById('admin-pass').value || '';
		var stored2 = localStorage.getItem('adminPassword') || '';
		var msg2 = document.getElementById('admin-msg');
		if (p === stored2 && p !== '') {
			sessionStorage.setItem('adminAuthed','true');
			try{ document.body.removeChild(wrap); } catch(e){}
			showToast('success','Signed in');
			cb();
		} else {
			if (msg2) msg2.textContent = 'Incorrect password';
		}
	});
}

window.addEventListener('storage', function(e) {
	if (e.key === 'products') {
		renderAdmin();
		renderShop();
	}
	if (e.key === 'cart') {
		updateCartCount();
		var d = document.querySelector('.cart-drawer');
		if (d && d.className.indexOf('open') !== -1) renderCartDrawer();
	}
});



window.addEventListener('scroll', function(){
	var h = document.querySelector('.site-header');
	if (!h) return;
	if (window.pageYOffset > 8) h.classList.add('scrolled'); else h.classList.remove('scrolled');
});

document.addEventListener('DOMContentLoaded', function() {
	if (document.getElementById('add-product-form')) {
		showAdminAuthIfNeeded(function() {
			var form = document.getElementById('add-product-form');
			form.addEventListener('submit', addProductFromForm);
			var bulkBtn = document.getElementById('bulk-add-40');
			if (bulkBtn) {
				bulkBtn.addEventListener('click', function(evt){
					if (evt && evt.preventDefault) evt.preventDefault();
					if (!confirm('Add 40 sample products?')) return;
					var replace = !!document.getElementById('replace-existing').checked;
					bulkAddSamples(40, replace);
				});
			}
			var logout = document.getElementById('admin-logout');
			if (logout) {
				logout.addEventListener('click', function(){
					sessionStorage.removeItem('adminAuthed');
					showToast('info','Logged out');
					showAdminAuthIfNeeded(function(){ renderAdmin(); });
				});
			}
			renderAdmin();
		});
	}

	if (document.getElementById('product-list')) {
		renderShop();
	}

	updateCartCount();
	var cartToggle = document.getElementById('cart-toggle');
	if (cartToggle) cartToggle.addEventListener('click', function(){ toggleCartDrawer(); });
});

