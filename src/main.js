
import { supabase, isSupabaseConfigured } from './supabase.js';
import './style.css';

const categories = ['All products', 'Earbuds', 'Power Banks', 'Smart Watches', 'Chargers', 'Cables', 'Accessories'];

const state = {
  products: [],
  category: 'All products',
  search: '',
  cart: [],
  session: null,
  profile: null,
  view: 'shop',
  busy: false,
  editingProductId: null
};

const money = n => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0
}).format(Number(n || 0));

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const placeholder = `<div class="product-placeholder"><span>O</span><small>ORAIMO</small></div>`;

function productImages(product) {
  let images = product?.image_urls;

  if (typeof images === 'string') {
    try {
      images = JSON.parse(images);
    } catch {
      images = [];
    }
  }

  if (!Array.isArray(images)) images = [];

  const valid = images
    .filter(url => typeof url === 'string')
    .map(url => url.trim())
    .filter(url => /^https?:\/\//i.test(url));

  if (product?.image_url && /^https?:\/\//i.test(product.image_url)) {
    valid.unshift(product.image_url.trim());
  }

  return [...new Set(valid)];
}

function parseImageLinks(value) {
  return [...new Set(
    String(value || '')
      .split(/[\n,]+/)
      .map(url => url.trim())
      .filter(url => /^https?:\/\//i.test(url))
  )];
}

function render() {
  const app = document.querySelector('#app');
  const count = state.cart.reduce((n, item) => n + item.quantity, 0);

  app.innerHTML = `
    <div class="announcement">KENYA-WIDE DELIVERY · SECURE CHECKOUT COMING SOON</div>

    <header class="header">
      <a class="brand" href="#" data-action="home">
        <span class="brand-mark">O</span>
        <span>ORAIMO <b>TECH STORE</b><small>INDEPENDENT RETAILER · KENYA</small></span>
      </a>

      <nav class="nav">
        <button data-action="home" class="${state.view === 'shop' ? 'active' : ''}">Shop</button>
        <button data-action="orders">My orders</button>
        ${state.profile?.role === 'admin'
          ? `<button data-action="admin" class="${state.view === 'admin' ? 'active' : ''}">Admin Dashboard</button>`
          : ''}
      </nav>

      <div class="header-actions">
        <button class="icon-button" aria-label="Account" data-action="account">
          ♙ <span class="desktop-only">${state.session ? 'Account' : 'Sign in'}</span>
        </button>
        <button class="cart-button" data-action="cart">Bag <span>${count}</span></button>
      </div>
    </header>

    <main>
      ${state.view === 'shop' ? shopView()
        : state.view === 'cart' ? cartView()
        : state.view === 'account' ? accountView()
        : state.view === 'orders' ? ordersView()
        : state.view === 'checkout' ? checkoutView()
        : adminView()}
    </main>

    <footer class="footer">
      <div>
        <div class="footer-brand">ORAIMO <b>TECH STORE</b></div>
        <p>Power your life. Connect smarter.</p>
        <small>An independent retailer of Oraimo products. Not the official Oraimo website.</small>
      </div>
      <div>
        <b>Customer care</b>
        <p>WhatsApp and contact details will be added before launch.</p>
        <small>© ${new Date().getFullYear()} Oraimo Tech Store</small>
      </div>
    </footer>

    <div id="toast" class="toast" role="status"></div>
  `;
}

function shopView() {
  const products = state.products.filter(p =>
    (state.category === 'All products' || p.category === state.category) &&
    (`${p.name} ${p.description || ''} ${p.category}`)
      .toLowerCase()
      .includes(state.search.toLowerCase())
  );

  return `
    <section class="hero">
      <div class="hero-copy">
        <div class="eyebrow"><i></i> SOUND · POWER · EVERYDAY TECH</div>
        <h1>Power your life.<br><em>Connect smarter.</em></h1>
        <p>Discover audio, charging and smart accessories for your everyday life.</p>
        <button class="primary-button" data-action="browse">Explore products <span>↘</span></button>
        <div class="hero-note">Independent Oraimo product retailer in Kenya</div>
      </div>

      <div class="hero-art">
        <div class="orb orb-one"></div>
        <div class="orb orb-two"></div>
        <div class="hero-device">
          <div class="device-ring"></div>
          <b>O</b>
          <small>POWER YOUR DAY</small>
        </div>
        <div class="float-label">TECH THAT<br><strong>KEEPS UP.</strong></div>
      </div>
    </section>

    <section class="trust-strip">
      <div><b>01</b><span>Genuine products<br><small>Supplier verification before launch</small></span></div>
      <div><b>02</b><span>Convenient ordering<br><small>Simple online shopping</small></span></div>
      <div><b>03</b><span>Kenya delivery<br><small>Delivery options to be confirmed</small></span></div>
    </section>

    <section class="catalogue" id="catalogue">
      <div class="section-heading">
        <div><div class="eyebrow">THE COLLECTION</div><h2>Find your next essential.</h2></div>
        <span class="result-count">${products.length} product${products.length === 1 ? '' : 's'}</span>
      </div>

      <div class="catalogue-tools">
        <div class="category-list">
          ${categories.map(c => `
            <button data-category="${esc(c)}" class="${state.category === c ? 'selected' : ''}">
              ${esc(c)}
            </button>
          `).join('')}
        </div>
        <label class="search">
          <span>⌕</span>
          <input id="search" placeholder="Search products…" value="${esc(state.search)}">
        </label>
      </div>

      ${products.length
        ? `<div class="product-grid">${products.map(productCard).join('')}</div>`
        : `
          <div class="empty-products">
            <div class="empty-icon">＋</div>
            <h3>${state.products.length ? 'No products found' : 'Our collection is being prepared.'}</h3>
            <p>${state.products.length
              ? 'Try another search or category.'
              : 'Product listings will appear here once genuine stock, supplier details and approved prices are added.'}</p>
            ${state.products.length ? '<button class="text-button" data-action="clear">Clear filters</button>' : ''}
          </div>
        `}
    </section>

    <section class="feature-band">
      <div>
        <div class="eyebrow">MADE FOR EVERYDAY</div>
        <h2>Small upgrades.<br><em>Better experiences.</em></h2>
      </div>
      <p>From your morning playlist to the power you need on the move, find practical tech essentials in one place.</p>
    </section>
  `;
}

function productCard(p) {
  const images = productImages(p);
  const mainImage = images[0];

  return `
    <article class="product-card">
      <div class="product-image">
        ${mainImage
          ? `<img data-gallery-main="${esc(p.id)}" src="${esc(mainImage)}" alt="${esc(p.name)}" loading="lazy" style="width:100%;height:100%;object-fit:contain;">`
          : placeholder}
        <span class="stock-tag">${Number(p.stock) > 0 ? 'IN STOCK' : 'OUT OF STOCK'}</span>
      </div>

      ${images.length > 1 ? `
        <div class="product-gallery-thumbs" style="display:flex;gap:7px;overflow-x:auto;padding:9px 2px;">
          ${images.map((url, index) => `
            <button
              type="button"
              data-gallery-thumb="${esc(p.id)}"
              data-image-url="${esc(url)}"
              aria-label="View product photo ${index + 1}"
              style="flex:0 0 52px;width:52px;height:52px;padding:3px;border:1px solid ${index === 0 ? '#f47721' : '#ddd'};border-radius:7px;background:#fff;overflow:hidden;"
            >
              <img src="${esc(url)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain;">
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="product-info">
        <small>${esc(p.category)}</small>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.description || '')}</p>
        <div class="product-bottom">
          <strong>${money(p.price)}</strong>
          <button data-add="${esc(p.id)}" ${Number(p.stock) < 1 ? 'disabled' : ''}>
            Add to bag <span>＋</span>
          </button>
        </div>
      </div>
    </article>
  `;
}

function cartView() {
  const total = state.cart.reduce((n, i) => n + Number(i.price) * i.quantity, 0);

  return `
    <section class="page-section">
      <div class="eyebrow">YOUR SELECTION</div>
      <h1>Shopping bag</h1>

      ${state.cart.length
        ? `
          <div class="cart-layout">
            <div class="cart-items">
              ${state.cart.map(i => `
                <div class="cart-item">
                  <div class="cart-thumb">
                    ${i.image_url ? `<img src="${esc(i.image_url)}">` : placeholder}
                  </div>
                  <div class="cart-desc">
                    <b>${esc(i.name)}</b>
                    <small>${money(i.price)} each</small>
                    <div class="quantity">
                      <button data-qty="${esc(i.id)}" data-change="-1">−</button>
                      <span>${i.quantity}</span>
                      <button data-qty="${esc(i.id)}" data-change="1">＋</button>
                    </div>
                  </div>
                  <strong>${money(i.price * i.quantity)}</strong>
                  <button class="remove" data-remove="${esc(i.id)}">×</button>
                </div>
              `).join('')}
            </div>

            <aside class="summary">
              <h3>Order summary</h3>
              <div><span>Subtotal</span><b>${money(total)}</b></div>
              <div><span>Delivery</span><span>Calculated at checkout</span></div>
              <hr>
              <div class="summary-total"><span>Total</span><b>${money(total)}</b></div>
              <button class="primary-button full" data-action="checkout">Continue to checkout ↗</button>
              <p class="fine-print">Payment and delivery options will be confirmed before your order is submitted.</p>
            </aside>
          </div>
        `
        : `
          <div class="empty-products">
            <h3>Your bag is empty.</h3>
            <p>Explore the collection and add products to your bag.</p>
            <button class="primary-button" data-action="home">Continue shopping</button>
          </div>
        `}
    </section>
  `;
}

function accountView() {
  if (state.session) {
    return `
      <section class="page-section narrow">
        <div class="eyebrow">YOUR ACCOUNT</div>
        <h1>Welcome back.</h1>
        <p>${esc(state.session.user.email)}</p>
        <p class="muted">Your account is ready. You can view your orders and manage your shopping.</p>
        <button class="primary-button" data-action="orders">View my orders</button>
        <button class="secondary-button" data-action="signout">Sign out</button>
      </section>
    `;
  }

  return `
    <section class="page-section narrow">
      <div class="eyebrow">CUSTOMER ACCOUNT</div>
      <h1>Sign in or create an account.</h1>
      <p class="muted">Create an account to place orders and track your purchases.</p>

      <form id="auth-form" class="form-card">
        <label>Email address<input name="email" type="email" required placeholder="you@example.com"></label>
        <label>Password<input name="password" type="password" minlength="6" required placeholder="At least 6 characters"></label>
        <label>Full name <span class="optional">(needed when creating account)</span><input name="full_name" placeholder="Your full name"></label>
        <div class="form-actions">
          <button class="primary-button" name="mode" value="signin">Sign in</button>
          <button class="secondary-button" name="mode" value="signup">Create account</button>
        </div>
      </form>
    </section>
  `;
}

function ordersView() {
  return `
    <section class="page-section narrow">
      <div class="eyebrow">ORDER HISTORY</div>
      <h1>My orders</h1>
      ${state.session
        ? '<div id="orders-list" class="loading-box">Loading your orders…</div>'
        : `
          <div class="empty-products">
            <p>Please sign in to view your orders.</p>
            <button class="primary-button" data-action="account">Sign in</button>
          </div>
        `}
    </section>
  `;
}

function adminView() {
  if (!state.profile || state.profile.role !== 'admin') {
    return `
      <section class="page-section narrow">
        <div class="eyebrow">STORE MANAGEMENT</div>
        <h1>Admin access</h1>
        <p class="muted">Sign in with the store administrator account to manage products and orders.</p>
        <button class="primary-button" data-action="account">Sign in</button>
      </section>
    `;
  }

  const editing = Boolean(state.editingProductId);

  return `
    <section class="page-section">
      <div class="eyebrow">STORE MANAGEMENT</div>
      <h1>Admin dashboard</h1>

      <div class="admin-grid">
        <form id="product-form" class="form-card">
          <h3>${editing ? 'Edit product' : 'Add a product'}</h3>

          <input type="hidden" name="product_id" value="${esc(state.editingProductId || '')}">

          <label>Product name<input name="name" required></label>
          <label>SKU<input name="sku"></label>

          <label>Category
            <select name="category">
              ${categories.slice(1).map(c => `<option>${esc(c)}</option>`).join('')}
            </select>
          </label>

          <label>Price (KES)<input name="price" type="number" min="0" step="1" required></label>
          <label>Stock quantity<input name="stock" type="number" min="0" step="1" required></label>

          <label>
            Product photo links
            <textarea
              name="image_urls"
              rows="6"
              placeholder="Paste one photo URL per line&#10;https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
            ></textarea>
            <small style="display:block;margin-top:5px;color:#777;">
              Paste multiple direct image links, one per line. The first photo becomes the main product image.
            </small>
          </label>

          <label>Description<textarea name="description" rows="3"></textarea></label>

          <button class="primary-button" type="submit">
            ${editing ? 'Update product' : 'Save product'}
          </button>

          ${editing
            ? '<button class="secondary-button" type="button" data-action="cancel-edit">Cancel editing</button>'
            : ''}
        </form>

        <div class="form-card">
          <h3>Products in store</h3>
          <div id="admin-products">Loading…</div>

          <h3 class="admin-subhead">Recent orders</h3>
          <div id="admin-orders">Loading…</div>
        </div>
      </div>
    </section>
  `;
}

function checkoutView() {
  const total = state.cart.reduce((n, i) => n + i.price * i.quantity, 0);

  return `
    <section class="page-section narrow">
      <div class="eyebrow">SECURE CHECKOUT</div>
      <h1>Delivery details</h1>

      ${!state.session
        ? `<div class="notice">Please <button class="inline-link" data-action="account">sign in</button> before placing an order.</div>`
        : `
          <form id="checkout-form" class="form-card">
            <label>Full name<input name="customer_name" required value="${esc(state.profile?.full_name || '')}"></label>
            <label>Phone number<input name="phone" required placeholder="07XXXXXXXX or 2547XXXXXXXX"></label>
            <label>Email<input name="email" type="email" value="${esc(state.session.user.email || '')}"></label>
            <label>County<input name="county" required placeholder="e.g. Nairobi"></label>
            <label>Delivery address / area<input name="delivery_address" required placeholder="Estate, street, town"></label>

            <div class="checkout-total"><span>Order subtotal</span><b>${money(total)}</b></div>
            <p class="fine-print">Delivery fee and payment method will be confirmed before payment. No payment is taken on this screen.</p>
            <button class="primary-button full">Place order request</button>
          </form>
        `}
    </section>
  `;
}

function toast(message) {
  const el = document.querySelector('#toast');
  if (!el) return;

  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3500);
}

function navigate(view) {
  state.view = view;
  render();

  if (view === 'orders') loadOrders();
  if (view === 'admin') loadAdmin();
}

function addToCart(id) {
  const p = state.products.find(x => x.id === id);
  if (!p || p.stock < 1) return;

  const existing = state.cart.find(x => x.id === id);

  if (existing) {
    if (existing.quantity >= p.stock) {
      return toast('You have reached the available stock.');
    }
    existing.quantity++;
  } else {
    state.cart.push({ ...p, quantity: 1 });
  }

  render();
  toast('Added to your bag.');
}

async function refreshProducts() {
  if (!supabase) {
    state.products = [];
    render();
    return;
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    toast('Could not load products. Check database connection and policies.');
    console.error(error);
  } else {
    state.products = data || [];
  }

  render();
}

async function refreshSession() {
  if (!supabase) return;

  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError) {
    console.error('Session error:', sessionError);
    return;
  }

  state.session = session;
  state.profile = null;

  if (session) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (error) {
      console.error('Profile loading error:', error);
      toast('Could not load your account permissions.');
    } else {
      state.profile = data;
    }
  }

  render();
}

async function loadOrders() {
  const box = document.querySelector('#orders-list');
  if (!box || !state.session) return;

  const { data, error } = await supabase
    .from('orders')
    .select('id,order_number,total,status,payment_status,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    box.textContent = 'Unable to load orders.';
    console.error(error);
    return;
  }

  box.innerHTML = data.length
    ? data.map(o => `
        <div class="order-row">
          <div><b>${esc(o.order_number)}</b><small>${new Date(o.created_at).toLocaleDateString()}</small></div>
          <div><b>${money(o.total)}</b><small>${esc(o.status)} · ${esc(o.payment_status)}</small></div>
        </div>
      `).join('')
    : 'No orders yet.';
}

async function loadAdmin() {
  const products = document.querySelector('#admin-products');
  const orders = document.querySelector('#admin-orders');

  if (!products || !state.profile || state.profile.role !== 'admin') return;

  const [p, o] = await Promise.all([
    supabase
      .from('products')
      .select('id,name,price,stock')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),

    supabase
      .from('orders')
      .select('order_number,total,status,created_at')
      .order('created_at', { ascending: false })
      .limit(10)
  ]);

  products.innerHTML = p.error
    ? `Unable to load products: ${esc(p.error.message)}`
    : (p.data || []).map(x => `
        <div class="admin-row">
          <span>
            ${esc(x.name)}
            <small>${Number(x.stock)} in stock</small>
          </span>
          <b>${money(x.price)}</b>
          <button type="button" data-edit-product="${esc(x.id)}" class="secondary-button">Edit</button>
          <button type="button" data-delete-product="${esc(x.id)}" class="remove">×</button>
        </div>
      `).join('') || 'No products added yet.';

  orders.innerHTML = o.error
    ? `Unable to load orders: ${esc(o.error.message)}`
    : (o.data || []).map(x => `
        <div class="admin-row">
          <span>${esc(x.order_number)}<small>${esc(x.status)}</small></span>
          <b>${money(x.total)}</b>
        </div>
      `).join('') || 'No orders yet.';
}

async function startEditingProduct(id) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    toast(error?.message || 'Could not find that product.');
    return;
  }

  state.editingProductId = data.id;
  render();

  const form = document.querySelector('#product-form');
  if (!form) return;

  form.elements.name.value = data.name || '';
  form.elements.sku.value = data.sku || '';
  form.elements.category.value = data.category || 'Accessories';
  form.elements.price.value = data.price ?? '';
  form.elements.stock.value = data.stock ?? '';
  form.elements.image_urls.value = productImages(data).join('\n');
  form.elements.description.value = data.description || '';

  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast('Product loaded. You can now edit its details and photo links.');
}

function cancelEditing() {
  state.editingProductId = null;
  render();
  loadAdmin();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!t) return;

  if (t.dataset.galleryThumb) {
    const main = document.querySelector(
      `[data-gallery-main="${CSS.escape(t.dataset.galleryThumb)}"]`
    );

    if (main) main.src = t.dataset.imageUrl;

    document.querySelectorAll(
      `[data-gallery-thumb="${CSS.escape(t.dataset.galleryThumb)}"]`
    ).forEach(button => {
      button.style.borderColor = button === t ? '#f47721' : '#ddd';
    });
    return;
  }

  if (t.dataset.action === 'home') navigate('shop');
  if (t.dataset.action === 'browse') {
    document.querySelector('#catalogue')?.scrollIntoView({ behavior: 'smooth' });
  }
  if (t.dataset.action === 'cart') navigate('cart');
  if (t.dataset.action === 'account') navigate('account');
  if (t.dataset.action === 'orders') navigate('orders');
  if (t.dataset.action === 'admin') navigate('admin');

  if (t.dataset.action === 'cancel-edit') {
    cancelEditing();
  }

  if (t.dataset.action === 'clear') {
    state.category = 'All products';
    state.search = '';
    render();
  }

  if (t.dataset.category) {
    state.category = t.dataset.category;
    render();
  }

  if (t.dataset.add) addToCart(t.dataset.add);

  if (t.dataset.remove) {
    state.cart = state.cart.filter(i => i.id !== t.dataset.remove);
    render();
  }

  if (t.dataset.qty) {
    const item = state.cart.find(i => i.id === t.dataset.qty);
    if (!item) return;

    const product = state.products.find(p => p.id === item.id);
    if (!product) return;

    item.quantity = Math.min(
      product.stock,
      Math.max(1, item.quantity + Number(t.dataset.change))
    );

    render();
  }

  if (t.dataset.action === 'checkout') navigate('checkout');

  if (t.dataset.action === 'signout') {
    await supabase.auth.signOut();
    state.session = null;
    state.profile = null;
    state.editingProductId = null;
    navigate('shop');
  }

  if (t.dataset.editProduct) {
    await startEditingProduct(t.dataset.editProduct);
  }

  if (t.dataset.deleteProduct) {
    if (confirm('Remove this product from the active catalogue?')) {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', t.dataset.deleteProduct);

      if (error) {
        toast(error.message);
      } else {
        toast('Product hidden from store.');
        await refreshProducts();
        loadAdmin();
      }
    }
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'search') {
    state.search = e.target.value;
    const pos = e.target.selectionStart;

    render();

    const input = document.querySelector('#search');
    input.focus();
    input.setSelectionRange(pos, pos);
  }
});

document.addEventListener('submit', async e => {
  e.preventDefault();

  if (e.target.id === 'auth-form') {
    const f = new FormData(e.target);
    const email = f.get('email');
    const password = f.get('password');
    const full_name = f.get('full_name');
    const mode = e.submitter?.value || 'signin';

    if (mode === 'signup' && !String(full_name || '').trim()) {
      return toast('Please enter your full name.');
    }

    const result = mode === 'signup'
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name },
            emailRedirectTo: 'https://oraimo-tech-store.netlify.app'
          }
        })
      : await supabase.auth.signInWithPassword({ email, password });

    if (result.error) return toast(result.error.message);

    if (mode === 'signup' && !result.data.session) {
      toast('Account created. Check your email to confirm your account.');
    } else {
      await refreshSession();
      navigate('shop');
      toast('You are signed in.');
    }
  }

  if (e.target.id === 'product-form') {
    if (state.busy) return;

    state.busy = true;

    const form = e.target;
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    const images = parseImageLinks(f.get('image_urls'));

    const payload = {
      name,
      sku: String(f.get('sku') || '').trim() || null,
      category: f.get('category'),
      price: Number(f.get('price')),
      stock: Number(f.get('stock')),
      image_url: images[0] || null,
      image_urls: images,
      description: String(f.get('description') || '').trim() || null
    };

    if (!name || !Number.isFinite(payload.price) || !Number.isFinite(payload.stock)) {
      state.busy = false;
      return toast('Please check the product details.');
    }

    if (String(f.get('image_urls') || '').trim() && images.length === 0) {
      state.busy = false;
      return toast('Please enter valid photo links beginning with https:// or http://.');
    }

    let result;

    if (state.editingProductId) {
      result = await supabase
        .from('products')
        .update(payload)
        .eq('id', state.editingProductId);
    } else {
      const slug = name.toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-5);

      result = await supabase
        .from('products')
        .insert({ ...payload, slug });
    }

    state.busy = false;

    if (result.error) {
      console.error('Product save error:', result.error);
      toast(result.error.message);
      return;
    }

    state.editingProductId = null;
    toast('Product saved successfully.');

    await refreshProducts();

    if (state.view === 'admin') {
      loadAdmin();
    }
  }

  if (e.target.id === 'checkout-form') {
    if (!state.cart.length) return toast('Your shopping bag is empty.');

    const f = new FormData(e.target);
    const items = state.cart.map(i => ({
      product_id: i.id,
      quantity: i.quantity
    }));

    const { error } = await supabase.rpc('create_customer_order', {
      p_items: items,
      p_customer_name: f.get('customer_name'),
      p_phone: f.get('phone'),
      p_email: f.get('email') || null,
      p_delivery_address: f.get('delivery_address'),
      p_county: f.get('county'),
      p_delivery_fee: 0
    });

    if (error) return toast(error.message);

    state.cart = [];
    navigate('orders');
    toast('Order request submitted. Payment is not yet enabled; the store will contact you to confirm.');
  }
});

if (!isSupabaseConfigured) {
  render();

  document.querySelector('main').insertAdjacentHTML(
    'afterbegin',
    `<div class="config-warning"><b>Setup required:</b> connect this website to your new Supabase project by adding the Project URL and Publishable key to the <code>.env</code> file. See README.</div>`
  );
} else {
  await refreshProducts();
  await refreshSession();

  supabase.auth.onAuthStateChange(async () => {
    await refreshSession();
  });
}
