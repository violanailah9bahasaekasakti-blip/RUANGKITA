const STORAGE_KEY = 'ruangkita-inventaris-v1';

const starterItems = [
  { id: 1, name: 'Spidol papan tulis', category: 'Alat tulis', location: 'Lemari kelas', quantity: 50, condition: 'Baik' },
  { id: 2, name: 'Buku tulis cadangan', category: 'Alat tulis', location: 'Rak buku', quantity: 24, condition: 'Baik' },
  { id: 3, name: 'Proyektor kelas', category: 'Elektronik', location: 'Meja guru', quantity: 3, condition: 'Baik' },
  { id: 4, name: 'Kipas angin', category: 'Elektronik', location: 'Sudut kelas', quantity: 2, condition: 'Perlu dicek' },
  { id: 5, name: 'Kursi siswa', category: 'Furnitur', location: 'Ruang kelas', quantity: 30, condition: 'Baik' },
  { id: 6, name: 'Sapu lantai', category: 'Kebersihan', location: 'Belakang kelas', quantity: 3, condition: 'Baik' },
  { id: 7, name: 'Penghapus papan', category: 'Alat tulis', location: 'Meja guru', quantity: 2, condition: 'Perlu perbaikan' },
  { id: 8, name: 'Tempat sampah', category: 'Kebersihan', location: 'Dekat pintu', quantity: 2, condition: 'Baik' }
];

const starterLoans = [
  { id: 1, itemId: 3, itemName: 'Proyektor kelas', borrower: 'Naya Putri', classroom: 'Gedung A, Ruang 10', quantity: 1, dueDate: dateOffset(2) },
  { id: 2, itemId: 1, itemName: 'Spidol papan tulis', borrower: 'Rafi Akbar', classroom: 'Gedung A, Ruang 10', quantity: 2, dueDate: dateOffset(1) }
];

const categoryIcons = {
  'Alat tulis': '✎',
  Elektronik: '⌁',
  Furnitur: '▦',
  Kebersihan: '✳',
  Lainnya: '◇'
};

const navNames = {
  ringkasan: 'Ringkasan',
  barang: 'Daftar barang',
  peminjaman: 'Peminjaman',
  perawatan: 'Perawatan'
};

let state = loadState();
let toastTimer;

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.loans)) return saved;
  } catch (error) {
    // Gunakan data awal jika penyimpanan browser tidak tersedia atau tidak valid.
  }

  return {
    items: starterItems.map(item => ({ ...item })),
    loans: starterLoans.map(loan => ({ ...loan }))
  };
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    showToast('Data tersimpan selama halaman ini dibuka.');
  }
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function formatDate(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(`${value}T00:00:00`));
}

function availableFor(item) {
  const borrowed = state.loans
    .filter(loan => loan.itemId === item.id)
    .reduce((sum, loan) => sum + loan.quantity, 0);

  return Math.max(0, item.quantity - borrowed);
}

function conditionClass(condition) {
  if (condition === 'Perlu perbaikan') return 'condition-repair';
  if (condition === 'Perlu dicek') return 'condition-check';
  return 'condition-good';
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function renderAll() {
  renderSummary();
  renderItems();
  renderLoans();
  renderCare();
  renderCategoryOptions();
}

function renderSummary() {
  const available = state.items.reduce((sum, item) => sum + availableFor(item), 0);
  const borrowed = state.loans.reduce((sum, loan) => sum + loan.quantity, 0);
  const attention = state.items.filter(item => item.condition !== 'Baik').length;

  document.getElementById('totalTypes').textContent = state.items.length;
  document.getElementById('availableUnits').textContent = available;
  document.getElementById('loanUnits').textContent = borrowed;
  document.getElementById('attentionCount').textContent = attention;
  document.getElementById('activeLoanBadge').textContent = `${state.loans.length} aktif`;
  document.getElementById('navItemCount').textContent = state.items.length;

  const categories = [...new Set(state.items.map(item => item.category))];
  const maxValue = Math.max(
    1,
    ...categories.map(category => state.items
      .filter(item => item.category === category)
      .reduce((sum, item) => sum + availableFor(item), 0))
  );

  document.getElementById('categorySummary').innerHTML = categories.length
    ? categories.map(category => {
      const quantity = state.items
        .filter(item => item.category === category)
        .reduce((sum, item) => sum + availableFor(item), 0);

      return `
        <div class="category-row">
          <div class="category-name">
            <span class="category-icon">${categoryIcons[category] || '◇'}</span>
            ${esc(category)}
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(4, quantity / maxValue * 100)}%"></div>
          </div>
          <span class="category-value">${quantity}</span>
        </div>
      `;
    }).join('')
    : '<div class="empty-small">Belum ada barang di inventaris.</div>';
}

function renderItems() {
  const query = document.getElementById('itemSearch').value.trim().toLowerCase();
  const category = document.getElementById('categoryFilter').value;
  const filtered = state.items.filter(item => (
    (category === 'all' || item.category === category)
    && `${item.name} ${item.category} ${item.location}`.toLowerCase().includes(query)
  ));

  document.getElementById('tableItemCount').textContent = state.items.length;
  document.getElementById('itemsTableBody').innerHTML = filtered.map(item => `
    <tr>
      <td>
        <div class="item-name-cell">
          <span class="item-mini-icon">${categoryIcons[item.category] || '◇'}</span>
          <span>${esc(item.name)}<small>ID barang #${item.id}</small></span>
        </div>
      </td>
      <td>${esc(item.category)}</td>
      <td>${esc(item.location)}</td>
      <td class="stock-cell">${availableFor(item)} <small>/ ${item.quantity} unit</small></td>
      <td><span class="condition-pill ${conditionClass(item.condition)}">${esc(item.condition)}</span></td>
    </tr>
  `).join('');
  document.getElementById('itemsEmpty').classList.toggle('hidden', filtered.length > 0);
}

function renderCategoryOptions() {
  const select = document.getElementById('categoryFilter');
  const selected = select.value || 'all';
  const categories = [...new Set(state.items.map(item => item.category))]
    .sort((a, b) => a.localeCompare(b, 'id'));

  select.innerHTML = '<option value="all">Semua kategori</option>'
    + categories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('');
  select.value = categories.includes(selected) ? selected : 'all';

  const loanSelect = document.getElementById('loanItemSelect');
  const previousItem = loanSelect.value;
  const availableItems = state.items.filter(item => availableFor(item) > 0);

  loanSelect.innerHTML = availableItems.length
    ? availableItems.map(item => `<option value="${item.id}">${esc(item.name)} · ${availableFor(item)} tersedia</option>`).join('')
    : '<option value="">Tidak ada barang tersedia</option>';

  if (availableItems.some(item => String(item.id) === previousItem)) {
    loanSelect.value = previousItem;
  }

  loanSelect.disabled = availableItems.length === 0;
  document.getElementById('loanQuantity').max = availableItems.length
    ? availableFor(availableItems.find(item => String(item.id) === loanSelect.value) || availableItems[0])
    : 1;
  document.getElementById('loanQuantity').disabled = availableItems.length === 0;
}

function renderLoans() {
  const count = state.loans.length;
  document.getElementById('loanListCount').textContent = `${count} aktif`;
  document.getElementById('loanListSubtitle').textContent = count
    ? `${count} peminjaman menunggu pengembalian`
    : 'Pantau barang yang belum kembali';

  document.getElementById('loansList').innerHTML = count
    ? [...state.loans].reverse().map(loan => `
      <article class="loan-card">
        <div class="loan-avatar">${esc(loan.borrower.trim().slice(0, 2).toUpperCase())}</div>
        <div class="loan-detail">
          <strong>${esc(loan.itemName)} <span class="loan-qty">×${loan.quantity}</span></strong>
          <span>Dipinjam oleh ${esc(loan.borrower)} · ${esc(loan.classroom || 'Ruang belum dicatat')} · batas ${formatDate(loan.dueDate)}</span>
        </div>
        <div class="loan-meta">
          <span>${formatDate(loan.dueDate)}</span>
          <button class="return-button" data-return-loan="${loan.id}">Kembalikan ✓</button>
        </div>
      </article>
    `).join('')
    : '<div class="loan-empty">Semua barang sudah kembali. Tidak ada peminjaman aktif ✦</div>';
}

function renderCare() {
  const items = state.items.filter(item => item.condition !== 'Baik');

  document.getElementById('careGrid').innerHTML = items.length
    ? items.map(item => `
      <article class="care-card">
        <span class="item-mini-icon">${categoryIcons[item.category] || '◇'}</span>
        <div class="care-info">
          <strong>${esc(item.name)}</strong>
          <span>${esc(item.location)} · ${esc(item.category)}</span>
        </div>
        <select aria-label="Kondisi ${esc(item.name)}" data-condition-item="${item.id}">
          <option${item.condition === 'Perlu dicek' ? ' selected' : ''}>Perlu dicek</option>
          <option${item.condition === 'Perlu perbaikan' ? ' selected' : ''}>Perlu perbaikan</option>
          <option>Baik</option>
        </select>
      </article>
    `).join('')
    : '<div class="care-empty"><strong>Semua barang dalam kondisi baik ✦</strong><span>Belum ada barang yang memerlukan perhatian.</span></div>';
}

function goToSlide(name) {
  if (!navNames[name]) return;

  document.querySelectorAll('.slide').forEach(slide => {
    slide.classList.toggle('active', slide.id === `slide-${name}`);
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.slide === name);
  });
  document.getElementById('currentPageLabel').textContent = navNames[name];
  history.replaceState(null, '', `#${name}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openModal() {
  const modal = document.getElementById('addItemModal');
  modal.classList.remove('hidden');
  document.getElementById('newItemName').focus();
}

function closeModal() {
  document.getElementById('addItemModal').classList.add('hidden');
}

function openCreatorModal() {
  document.getElementById('creatorModal').classList.remove('hidden');
}

function closeCreatorModal() {
  document.getElementById('creatorModal').classList.add('hidden');
}

function saveClassInfo() {
  const classroom = document.getElementById('defaultClassroom').value.trim();
  classFooterLabel.textContent = classGroupSelect.value;
  document.getElementById('loanClassroom').value = classroom;

  try {
    localStorage.setItem('ruangkita-kelas10-jurusan', classGroupSelect.value);
    localStorage.setItem('ruangkita-ruang-kelas-v1', classroom);
  } catch (error) {
    // Data tetap berlaku selama halaman ini dibuka.
  }

  showToast('Data kelas berhasil disimpan.');
}

function addItem(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const item = {
    id: Date.now(),
    name: document.getElementById('newItemName').value.trim(),
    category: document.getElementById('newItemCategory').value,
    quantity: Number(document.getElementById('newItemQuantity').value),
    location: document.getElementById('newItemLocation').value.trim(),
    condition: document.getElementById('newItemCondition').value
  };

  if (!item.name || !item.location || !Number.isInteger(item.quantity) || item.quantity < 1) return;

  state.items.push(item);
  saveState();
  renderAll();
  form.reset();
  closeModal();
  showToast(`${item.name} berhasil ditambahkan.`);
}

function addLoan(event) {
  event.preventDefault();

  const item = state.items.find(entry => String(entry.id) === document.getElementById('loanItemSelect').value);
  const quantity = Number(document.getElementById('loanQuantity').value);
  const borrower = document.getElementById('borrowerName').value.trim();
  const classroom = document.getElementById('loanClassroom').value.trim();
  const dueDate = document.getElementById('returnDate').value;

  if (!item || !borrower || !classroom || !dueDate || !Number.isInteger(quantity) || quantity < 1 || quantity > availableFor(item)) {
    document.getElementById('loanFeedback').textContent = 'Periksa kembali jumlah barang yang tersedia.';
    return;
  }

  state.loans.push({
    id: Date.now(),
    itemId: item.id,
    itemName: item.name,
    borrower,
    classroom,
    quantity,
    dueDate
  });
  saveState();
  renderAll();
  event.currentTarget.reset();
  document.getElementById('returnDate').value = dateOffset(7);
  document.getElementById('loanFeedback').textContent = '';
  showToast(`Peminjaman ${item.name} berhasil dicatat.`);
}

function returnLoan(event) {
  const button = event.target.closest('[data-return-loan]');
  if (!button) return;

  const loanId = Number(button.dataset.returnLoan);
  const loan = state.loans.find(entry => entry.id === loanId);
  state.loans = state.loans.filter(entry => entry.id !== loanId);
  saveState();
  renderAll();

  if (loan) showToast(`${loan.itemName} sudah dikembalikan.`);
}

function updateItemCondition(event) {
  const select = event.target.closest('[data-condition-item]');
  if (!select) return;

  const item = state.items.find(entry => entry.id === Number(select.dataset.conditionItem));
  if (!item) return;

  item.condition = select.value;
  saveState();
  renderAll();
  showToast(`Kondisi ${item.name} diperbarui.`);
}

const classGroupSelect = document.getElementById('classGroupSelect');
const classFooterLabel = document.getElementById('classFooterLabel');

function loadClassInfo() {
  try {
    const savedClassGroup = localStorage.getItem('ruangkita-kelas10-jurusan');
    const hasSavedOption = [...classGroupSelect.options]
      .some(option => option.value === savedClassGroup);

    if (hasSavedOption) classGroupSelect.value = savedClassGroup;
  } catch (error) {
    // Gunakan pilihan kelas default jika penyimpanan browser tidak tersedia.
  }

  classFooterLabel.textContent = classGroupSelect.value;

  try {
    document.getElementById('defaultClassroom').value = localStorage.getItem('ruangkita-ruang-kelas-v1') || '';
  } catch (error) {
    // Lokasi kelas dapat diisi manual jika penyimpanan browser tidak tersedia.
  }
}

document.querySelectorAll('[data-slide]').forEach(button => {
  button.addEventListener('click', () => goToSlide(button.dataset.slide));
});
document.querySelectorAll('[data-go-slide]').forEach(button => {
  button.addEventListener('click', () => goToSlide(button.dataset.goSlide));
});
document.querySelectorAll('[data-open-add]').forEach(button => {
  button.addEventListener('click', openModal);
});
document.querySelectorAll('[data-open-creator]').forEach(button => {
  button.addEventListener('click', openCreatorModal);
});
document.getElementById('closeCreatorModal').addEventListener('click', closeCreatorModal);
document.querySelectorAll('.creator-photo[href="#"]').forEach(link => {
  link.addEventListener('click', event => event.preventDefault());
});
document.getElementById('creatorModal').addEventListener('click', event => {
  if (event.target.id === 'creatorModal') closeCreatorModal();
});

document.getElementById('itemSearch').addEventListener('input', renderItems);
document.getElementById('categoryFilter').addEventListener('change', renderItems);
document.getElementById('classInfoForm').addEventListener('submit', event => {
  event.preventDefault();
  saveClassInfo();
});
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);
document.getElementById('addItemModal').addEventListener('click', event => {
  if (event.target.id === 'addItemModal') closeModal();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeModal();
    closeCreatorModal();
  }
});
document.getElementById('loanItemSelect').addEventListener('change', () => {
  const item = state.items.find(entry => String(entry.id) === document.getElementById('loanItemSelect').value);
  document.getElementById('loanQuantity').max = item ? availableFor(item) : 1;
});
document.getElementById('addItemForm').addEventListener('submit', addItem);
document.getElementById('loanForm').addEventListener('submit', addLoan);
document.getElementById('loansList').addEventListener('click', returnLoan);
document.getElementById('careGrid').addEventListener('change', updateItemCondition);

loadClassInfo();
document.getElementById('classGroupSelect').addEventListener('change', () => {
  classFooterLabel.textContent = classGroupSelect.value;

  try {
    localStorage.setItem('ruangkita-kelas10-jurusan', classGroupSelect.value);
  } catch (error) {
    // Pilihan tetap berlaku selama sesi halaman ini.
  }
});

document.getElementById('todayLabel').textContent = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
}).format(new Date());
document.getElementById('returnDate').value = dateOffset(7);

const whiteboardMarkers = state.items.find(item => item.name === 'Spidol papan tulis');
if (whiteboardMarkers && whiteboardMarkers.quantity !== 50) {
  whiteboardMarkers.quantity = 50;
  saveState();
}

const projector = state.items.find(item => item.name === 'Proyektor kelas');
if (projector && projector.quantity !== 3) {
  projector.quantity = 3;
  saveState();
}

renderAll();

const initialSlide = location.hash.slice(1);
if (navNames[initialSlide]) goToSlide(initialSlide);
