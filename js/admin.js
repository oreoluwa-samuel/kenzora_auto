
/* =====================================================
   KENZORA AUTO - ADMIN DASHBOARD
   Firebase Authentication + Firestore
   Add / Edit / Sold / Delete vehicles
   Cloudinary photo uploads
===================================================== */

(() => {
  'use strict';

  // Firebase configuration version
  const ADMIN_FB_VER = '10.12.2';

  const ADMIN_FB = (module) =>
    import(`https://www.gstatic.com/firebasejs/${ADMIN_FB_VER}/firebase-${module}.js`);

  const $ = (selector) => document.querySelector(selector);
  const root = $('#app');

  if (!root) {
    console.error('Kenzora Admin: #app element not found.');
    return;
  }

  // Firebase configuration
  const fbConfig =
    typeof FIREBASE_CONFIG !== 'undefined'
      ? FIREBASE_CONFIG
      : typeof firebaseConfig !== 'undefined'
        ? firebaseConfig
        : null;

  if (!fbConfig) {
    root.innerHTML = `
      <div class="adm-login">
        <h2>Firebase setup needed</h2>
        <p>Please configure FIREBASE_CONFIG in js/firebase-config.js.</p>
      </div>
    `;
    return;
  }

  // Vehicle form fields
  const F = [
    ['year', 'Year', 'number'],
    ['make', 'Make'],
    ['model', 'Model'],
    ['trim', 'Trim'],
    ['price', 'Our price (USD)', 'number'],
    ['estRetail', 'Estimated retail value (USD)', 'number'],
    ['odometer', 'Odometer (miles)', 'number'],
    ['primaryDamage', 'Primary damage'],
    ['secondaryDamage', 'Secondary damage'],
    ['cylinders', 'Cylinders', 'number'],
    ['engine', 'Engine type (e.g. 4.4L V8)'],
    ['color', 'Color'],
    ['interiorColor', 'Interior color'],
    ['transmission', 'Transmission', ['Automatic', 'Manual']],
    ['vehicleType', 'Vehicle type', ['Automobile', 'SUV', 'Truck', 'Van']],
    ['drivetrain', 'Drivetrain', ['FWD', 'RWD', 'AWD', '4WD']],
    ['fuel', 'Fuel', ['Gasoline', 'Hybrid', 'Diesel', 'Electric']],
    ['body', 'Body style'],
    ['doors', 'Doors', 'number'],
    ['hasKey', 'Has key', ['Yes', 'No']],
    ['title', 'Title status', ['Rebuilt', 'Salvage']],
    ['stock', 'Stock #'],
    ['vin', 'VIN'],
    ['location', 'Location'],
    ['status', 'Status', ['available', 'sold', 'draft']],
    ['highlights', 'Highlights (e.g. Run and Drive)', 'text', 'w'],
    ['repair', 'Repair work done', 'textarea', 'w'],
    ['notes', 'Notes', 'textarea', 'w']
  ];

  // Main dashboard
  (async () => {
    try {
      const [{ initializeApp }, A, S] = await Promise.all([
        ADMIN_FB('app'),
        ADMIN_FB('auth'),
        ADMIN_FB('firestore')
      ]);

      const app = initializeApp(fbConfig);
      const auth = A.getAuth(app);
      const db = S.getFirestore(app);
      const col = S.collection(db, 'cars');

      let cars = [];
      let edit = null;
      let ph = { before: [], after: [] };

      // Image URL helper
      const imageUrl = (url, width = 200) => {
        if (typeof cl === 'function') {
          return cl(url, width);
        }
        return url;
      };

      // Authentication listener
      A.onAuthStateChanged(auth, user => {
        if (user) {
          list();
        } else {
          login();
        }
      });

      // Login screen
      function login() {
        root.innerHTML = `
          <form class="adm-login" id="lf">
            <h2>Admin login</h2>
            <input name="e" type="email"
              placeholder="Email address" required>
            <input name="p" type="password"
              placeholder="Password" required>
            <button class="btn">Log in</button>
            <p class="msg" id="lm"></p>
          </form>
        `;

        $('#lf').onsubmit = async e => {
          e.preventDefault();

          try {
            await A.signInWithEmailAndPassword(
              auth,
              e.target.e.value,
              e.target.p.value
            );
          } catch (error) {
            $('#lm').textContent =
              'Login failed. Check your email and password.';
            console.error(error);
          }
        };
      }

      // Load vehicle inventory
      async function list() {
        try {
          const snapshot = await S.getDocs(col);

          cars = snapshot.docs
            .map(d => ({ ...d.data(), id: d.id }))
            .sort((a, b) =>
              (b.createdAt || 0) - (a.createdAt || 0)
            );

          root.innerHTML = `
            <div class="adm">
              <div class="adm-bar">
                <h2>Inventory (${cars.length})</h2>
                <div>
                  <button class="btn" id="add">+ Add car</button>
                  <button class="btn out" id="out">Log out</button>
                </div>
              </div>

              <div class="tw">
                <table>
                  <tr>
                    <th></th>
                    <th>Car</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>

                  ${cars.map(c => `
                    <tr>
                      <td>
                        ${(c.after || c.before || [])[0]
                          ? `<img src="${imageUrl(
                              (c.after || c.before)[0], 200
                            )}">`
                          : ''}
                      </td>

                      <td>
                        ${c.year || ''} ${c.make || ''}
                        ${c.model || ''} ${c.trim || ''}
                        <br>
                        <small>${c.stock || ''}</small>
                      </td>

                      <td>
                        $${Number(c.price || 0).toLocaleString()}
                      </td>

                      <td>${c.status || 'available'}</td>

                      <td class="act">
                        <button data-a="edit" data-i="${c.id}">
                          Edit
                        </button>

                        <button data-a="sold" data-i="${c.id}">
                          ${c.status === 'sold' ? 'Relist' : 'Mark sold'}
                        </button>

                        <button class="del" data-a="del"
                          data-i="${c.id}">
                          Delete
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </table>
              </div>
            </div>
          `;

          $('#add').onclick = () => form(null);
          $('#out').onclick = () => A.signOut(auth);

          root.querySelector('table').onclick = async e => {
            const action = e.target.dataset.a;
            const car = cars.find(
              x => x.id === e.target.dataset.i
            );

            if (!action || !car) return;

            try {
              if (action === 'edit') {
                form(car);
              }

              if (action === 'sold') {
                await S.updateDoc(
                  S.doc(db, 'cars', car.id),
                  {
                    status: car.status === 'sold'
                      ? 'available'
                      : 'sold'
                  }
                );

                await list();
              }

              if (
                action === 'del' &&
                confirm(
                  'Delete this car permanently? Use Mark sold to keep a record.'
                )
              ) {
                await S.deleteDoc(S.doc(db, 'cars', car.id));
                await list();
              }
            } catch (error) {
              alert('Action failed: ' + error.message);
              console.error(error);
            }
          };

        } catch (error) {
          console.error('Inventory loading error:', error);

          root.innerHTML = `
            <div class="adm-login">
              <h2>Unable to load inventory</h2>
              <p>${error.message}</p>
              <button class="btn" onclick="location.reload()">
                Try again
              </button>
            </div>
          `;
        }
      }

      // Photo thumbnails
      function thumbs(key) {
        return `
          <div class="thumbs" id="t-${key}">
            ${ph[key].map((url, i) => `
              <div>
                <img src="${imageUrl(url, 200)}">
                <b data-k="${key}" data-i="${i}">×</b>
              </div>
            `).join('')}
          </div>
        `;
      }

      // Add / Edit vehicle form
      function form(car) {
        edit = car;

        ph = {
          before: [...(car?.before || [])],
          after: [...(car?.after || [])]
        };

        const v = car || {
          status: 'available',
          title: 'Rebuilt',
          transmission: 'Automatic',
          fuel: 'Gasoline',
          hasKey: 'Yes',
          vehicleType: 'Automobile'
        };

        const modal = document.createElement('div');
        modal.className = 'modal';

        modal.innerHTML = `
          <div>
            <h2>${car ? 'Edit car' : 'Add car'}</h2>

            <form id="cf">
              <div class="adm-form">

                ${F.map(([key, label, type, width]) => {

                  if (Array.isArray(type)) {
                    return `
                      <label>
                        ${label}
                        <select name="${key}">
                          ${type.map(option => `
                            <option ${v[key] === option ? 'selected' : ''}>
                              ${option}
                            </option>
                          `).join('')}
                        </select>
                      </label>
                    `;
                  }

                  if (type === 'textarea') {
                    return `
                      <label class="w">
                        ${label}
                        <textarea name="${key}" rows="2">${v[key] || ''}</textarea>
                      </label>
                    `;
                  }

                  return `
                    <label class="${width || ''}">
                      ${label}
                      <input
                        name="${key}"
                        type="${type || 'text'}"
                        value="${v[key] ?? ''}"
                        ${['year', 'make', 'model', 'price', 'odometer']
                          .includes(key) ? 'required' : ''}
                      >
                    </label>
                  `;

                }).join('')}

                <label class="w">
                  After-repair photos (select several)
                  <input type="file" id="fa"
                    accept="image/*" multiple>
                </label>

                <div class="w">${thumbs('after')}</div>

                <label class="w">
                  Before / auction photos (select several)
                  <input type="file" id="fb"
                    accept="image/*" multiple>
                </label>

                <div class="w">${thumbs('before')}</div>

              </div>

              <p class="msg" id="fm"></p>

              <p>
                <button class="btn">Save car</button>
                <button type="button" class="btn out" id="cx">
                  Cancel
                </button>
              </p>
            </form>
          </div>
        `;

        document.body.appendChild(modal);

        $('#cx').onclick = () => modal.remove();

        modal.addEventListener('click', e => {
          const key = e.target.dataset.k;

          if (key) {
            ph[key].splice(+e.target.dataset.i, 1);
            $('#t-' + key).outerHTML = thumbs(key);
          }
        });

        // Upload photos to Cloudinary
        async function upload(input, key) {
          if (!input.files.length) return;

          if (typeof CLOUDINARY === 'undefined' ||
              !CLOUDINARY.cloudName ||
              !CLOUDINARY.preset) {
            throw new Error(
              'Cloudinary configuration is missing.'
            );
          }

          for (const file of input.files) {
            $('#fm').textContent = 'Uploading ' + file.name + '…';

            const data = new FormData();
            data.append('file', file);
            data.append('upload_preset', CLOUDINARY.preset);

            const response = await fetch(
              `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`,
              {
                method: 'POST',
                body: data
              }
            );

            const result = await response.json();

            if (!response.ok || !result.secure_url) {
              throw new Error(
                result.error?.message || 'Photo upload failed.'
              );
            }

            ph[key].push(result.secure_url);
          }

          input.value = '';
          $('#t-' + key).outerHTML = thumbs(key);
        }

        // Save vehicle
        $('#cf').onsubmit = async e => {
          e.preventDefault();

          const saveButton = e.submitter;
          saveButton.disabled = true;

          try {
            await upload($('#fa'), 'after');
            await upload($('#fb'), 'before');

            const data = Object.fromEntries(
              new FormData(e.target)
            );

            [
              'year',
              'price',
              'estRetail',
              'odometer',
              'cylinders',
              'doors'
            ].forEach(key => {
              data[key] = data[key] === ''
                ? null
                : Number(data[key]);
            });

            const vehicle = {
              ...data,
              before: ph.before,
              after: ph.after,
              sample: false
            };

            if (edit) {
              await S.updateDoc(
                S.doc(db, 'cars', edit.id),
                vehicle
              );
            } else {
              await S.addDoc(col, {
                ...vehicle,
                createdAt: Date.now()
              });
            }

            modal.remove();
            await list();

          } catch (error) {
            $('#fm').textContent = 'Error: ' + error.message;
            console.error(error);
            saveButton.disabled = false;
          }
        };
      }

    } catch (error) {
      console.error('Kenzora Admin initialization error:', error);

      root.innerHTML = `
        <div class="adm-login">
          <h2>Dashboard initialization failed</h2>
          <p>${error.message}</p>
          <button class="btn" onclick="location.reload()">
            Reload dashboard
          </button>
        </div>
      `;
    }
  })();

})();
