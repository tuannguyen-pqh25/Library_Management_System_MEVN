import ExcelJS from 'exceljs';
import DocGiaService from './docgia.service';
import SachService from './sach.service';
import MuonSachService from './muonsach.service';
import NhaXuatBanService from './nhaxuatban.service';
import NhanVienService from './nhanvien.service';

// Template chuẩn BaoCao_ThuVien_*.xlsx — bảng màu xanh lá, font Calibri
const THEME = {
  primary: 'FF2E5B44',
  section: 'FFEAF2EC',
  total: 'FFF4F7F4',
  text: 'FF27352C',
  muted: 'FF5E6A61',
  border: 'FFD9E2DB',
  white: 'FFFFFFFF',
};
const FONT = 'Calibri';
const FINE_PER_DAY = 5000;

const ACTIVE_STATUSES = ['chờ duyệt', 'đã duyệt', 'đang mượn', 'chờ gia hạn', 'đang chờ trả', 'quá hạn'];

function asArray(res) {
  return Array.isArray(res?.data) ? res.data : [];
}

function displayId(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if (value.$oid) return String(value.$oid);
    if (typeof value.toString === 'function') {
      const str = value.toString();
      return str === '[object Object]' ? '' : str;
    }
    return '';
  }
  return String(value);
}

function number(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDate(value) {
  const d = toDate(value);
  if (!d) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function formatDateTime(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} ${formatDate(date)}`;
}

function titleStatus(status) {
  const map = {
    'chờ duyệt': 'Chờ duyệt',
    'đã duyệt': 'Đã duyệt',
    'đang mượn': 'Đang mượn',
    'chờ gia hạn': 'Chờ gia hạn',
    'đang chờ trả': 'Đang chờ trả',
    'đã trả': 'Đã trả',
    'quá hạn': 'Quá hạn',
    'từ chối': 'Từ chối',
  };
  return map[String(status || '').trim().toLowerCase()] || status || '';
}

function calcFine(record, now) {
  const dueDate = toDate(record.ngayTra);
  if (!dueDate) return { days: 0, amount: 0 };
  const reference = toDate(record.ngayTraThucTe) || now;
  let days = Math.floor((reference - dueDate) / 86400000);
  if (days < 0) days = 0;
  if (String(record.trangThai || '').toLowerCase() === 'quá hạn' && days === 0) days = 1;
  return { days, amount: days * FINE_PER_DAY * number(record.soLuong || 1) };
}

class ExportService {
  // ---------- Styling helpers ----------
  #styleTitle(ws, row, lastCol, text) {
    ws.mergeCells(row, 1, row, lastCol);
    const cell = ws.getCell(row, 1);
    cell.value = text;
    cell.font = { name: FONT, size: 15, bold: true, color: { argb: THEME.primary } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getRow(row).height = 28;
  }

  #styleSubtitle(ws, row, lastCol, text) {
    ws.mergeCells(row, 1, row, lastCol);
    const cell = ws.getCell(row, 1);
    cell.value = text;
    cell.font = { name: FONT, size: 10, color: { argb: THEME.muted } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getRow(row).height = 18;
  }

  #styleSection(ws, row, lastCol, text) {
    ws.mergeCells(row, 1, row, lastCol);
    const cell = ws.getCell(row, 1);
    cell.value = text;
    cell.font = { name: FONT, size: 11, bold: true, color: { argb: THEME.text } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.section } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getRow(row).height = 22;
  }

  #styleHeaderRow(ws, row, lastCol) {
    const line = { style: 'thin', color: { argb: THEME.border } };
    for (let col = 1; col <= lastCol; col += 1) {
      const cell = ws.getCell(row, col);
      cell.font = { name: FONT, size: 11, bold: true, color: { argb: THEME.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.primary } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: line, left: line, bottom: line, right: line };
    }
    ws.getRow(row).height = 24;
  }

  #styleBodyRow(ws, row, lastCol, aligns = {}) {
    const line = { style: 'thin', color: { argb: THEME.border } };
    for (let col = 1; col <= lastCol; col += 1) {
      const cell = ws.getCell(row, col);
      cell.font = { name: FONT, size: 10.5, color: { argb: THEME.text } };
      cell.alignment = { vertical: 'middle', horizontal: aligns[col] || 'left' };
      cell.border = { top: line, left: line, bottom: line, right: line };
    }
    ws.getRow(row).height = 20;
  }

  #styleTotalRow(ws, row, lastCol) {
    const line = { style: 'thin', color: { argb: THEME.border } };
    for (let col = 1; col <= lastCol; col += 1) {
      const cell = ws.getCell(row, col);
      cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: THEME.text } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.total } };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.border = { top: line, left: line, bottom: line, right: line };
    }
    ws.getRow(row).height = 22;
  }

  #putRow(ws, row, values, aligns = {}, numberCols = []) {
    values.forEach((value, index) => {
      ws.getCell(row, index + 1).value = value === undefined ? null : value;
    });
    this.#styleBodyRow(ws, row, values.length, aligns);
    numberCols.forEach(col => {
      ws.getCell(row, col).numFmt = '#,##0';
      if (!aligns[col]) ws.getCell(row, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });
  }

  #setWidths(ws, widths) {
    ws.columns = widths.map(width => ({ width }));
  }

  #freezeHeader(ws) {
    ws.views = [{ state: 'frozen', ySplit: 4 }];
  }

  // ---------- Data gathering ----------
  async getAllData(now) {
    const [docGiaRes, sachRes, muonSachRes, nxbRes, nhanVienRes] = await Promise.all([
      DocGiaService.getAll().catch(() => ({ data: [] })),
      SachService.getAll().catch(() => ({ data: [] })),
      MuonSachService.getAll().catch(() => ({ data: [] })),
      NhaXuatBanService.getAll().catch(() => ({ data: [] })),
      NhanVienService.getAll().catch(() => ({ data: [] })),
    ]);

    const docGias = asArray(docGiaRes);
    const saches = asArray(sachRes);
    const rawBorrows = asArray(muonSachRes);
    const nhaXuatBans = asArray(nxbRes);
    const nhanViens = asArray(nhanVienRes);

    const sachById = new Map();
    saches.forEach(sach => {
      if (sach._id) sachById.set(displayId(sach._id), sach);
      if (sach.MaSach) sachById.set(String(sach.MaSach), sach);
    });
    const nxbByMa = new Map();
    nhaXuatBans.forEach(nxb => {
      if (nxb.MaNXB) nxbByMa.set(String(nxb.MaNXB), nxb.TenNXB || '');
      if (nxb._id) nxbByMa.set(displayId(nxb._id), nxb.TenNXB || '');
    });

    // MySQL template dùng mã phiếu tăng dần; MongoDB dùng ObjectId nên đánh số theo thứ tạo.
    const chronological = [...rawBorrows].sort((a, b) => {
      const ta = toDate(a.createdAt || a.ngayMuon)?.getTime() || 0;
      const tb = toDate(b.createdAt || b.ngayMuon)?.getTime() || 0;
      return ta - tb;
    });
    const maPhieuMap = new Map();
    chronological.forEach((record, index) => maPhieuMap.set(record, index + 1));

    const borrows = rawBorrows.map(record => {
      const sach = sachById.get(displayId(record.sachId)) || sachById.get(String(record.MaSach || ''));
      const fine = calcFine(record, now);
      return {
        ...record,
        maPhieu: maPhieuMap.get(record),
        tenSach: record.TenSach || sach?.TenSach || '',
        maSach: record.MaSach || sach?.MaSach || '',
        tacGia: record.TacGia || sach?.TacGia || '',
        theLoai: record.TheLoai || sach?.TheLoai || '',
        tenDocGia: record.TenDocGia || '',
        maDocGia: record.MaDocGia || '',
        dienThoaiDocGia: record.DienThoaiDocGia || '',
        emailDocGia: record.EmailDocGia || '',
        daysOverdue: fine.days,
        tienPhatTamTinh: fine.amount,
      };
    });

    return { docGias, saches, borrows, nhaXuatBans, nhanViens, nxbByMa };
  }

  #buildStats(data, now) {
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const { borrows, saches, docGias, nhanViens, nhaXuatBans } = data;

    const inMonth = borrows.filter(b => {
      const d = toDate(b.ngayMuon);
      return d && d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
    });
    const inYear = borrows.filter(b => {
      const d = toDate(b.ngayMuon);
      return d && d.getFullYear() === currentYear;
    });

    const countStatus = status => borrows.filter(b => String(b.trangThai || '').toLowerCase() === status).length;
    const monthly = Array.from({ length: 12 }, (_, index) => {
      const rows = borrows.filter(b => {
        const d = toDate(b.ngayMuon);
        return d && d.getFullYear() === currentYear && d.getMonth() + 1 === index + 1;
      });
      return { soPhieu: rows.length, soQuyen: rows.reduce((sum, b) => sum + number(b.soLuong || 1), 0) };
    });

    const distinct = field => new Set(saches.map(s => String(s[field] || '').trim()).filter(Boolean)).size;
    const tongSoQuyen = saches.reduce((sum, s) => sum + number(s.SoQuyen), 0);

    return {
      currentMonth,
      currentYear,
      sachMuonThang: inMonth.reduce((sum, b) => sum + number(b.soLuong || 1), 0),
      docGiaDaMuonNam: new Set(inYear.map(b => displayId(b.docGiaId))).size,
      tongPhieu: borrows.length,
      choDuyet: countStatus('chờ duyệt'),
      dangMuon: countStatus('đang mượn'),
      dangChoTra: countStatus('đang chờ trả'),
      quaHan: countStatus('quá hạn'),
      daTra: countStatus('đã trả'),
      tuChoi: countStatus('từ chối'),
      tienPhatDaThu: borrows.reduce((sum, b) => sum + number(b.tienPhat), 0),
      tienPhatTamTinh: borrows
        .filter(b => String(b.trangThai || '').toLowerCase() === 'quá hạn')
        .reduce((sum, b) => sum + number(b.tienPhatTamTinh), 0),
      tongDauSach: saches.length,
      tongSoQuyen,
      tongGiaTri: saches.reduce((sum, s) => sum + number(s.DonGia) * number(s.SoQuyen), 0),
      tongTacGia: distinct('TacGia'),
      tongTheLoai: distinct('TheLoai'),
      tongNXB: nhaXuatBans.length,
      tongDocGia: docGias.length,
      tongNhanVien: nhanViens.length,
      monthly,
    };
  }

  // ---------- Sheet 1: TongQuan ----------
  #createOverviewSheet(wb, data, stats, now, exporter) {
    const ws = wb.addWorksheet('TongQuan');
    this.#setWidths(ws, [41, 16, 39, 14]);
    this.#styleTitle(ws, 1, 4, 'BÁO CÁO TỔNG QUAN HOẠT ĐỘNG THƯ VIỆN');
    this.#styleSubtitle(ws, 2, 4, `Kỳ báo cáo: Tháng ${stats.currentMonth}/${stats.currentYear} | Ngày xuất: ${formatDateTime(now)} | Người xuất: ${exporter}`);

    this.#styleSection(ws, 4, 3, '1. CHỈ SỐ HOẠT ĐỘNG MƯỢN TRẢ');
    this.#putRow(ws, 5, ['Chỉ tiêu', 'Giá trị', 'Ghi chú']);
    this.#styleHeaderRow(ws, 5, 3);

    const activityRows = [
      ['Sách mượn trong tháng', stats.sachMuonThang, `Tháng ${stats.currentMonth}/${stats.currentYear}`],
      ['Độc giả đã mượn trong năm', stats.docGiaDaMuonNam, `Độc giả duy nhất năm ${stats.currentYear}`],
      ['Tổng số phiếu mượn', stats.tongPhieu, 'Toàn hệ thống'],
      ['Phiếu chờ duyệt', stats.choDuyet, 'Đang chờ nhân viên duyệt'],
      ['Phiếu đang mượn', stats.dangMuon, `Trong đó ${stats.dangChoTra} phiếu chờ xác nhận trả`],
      ['Phiếu quá hạn chưa trả', stats.quaHan, 'Hạn trả nhỏ hơn ngày xuất báo cáo'],
      ['Phiếu đã trả', stats.daTra, 'Đã hoàn tất trả sách'],
      ['Phiếu bị từ chối', stats.tuChoi, 'Không được duyệt'],
      ['Tổng tiền phạt đã thu (VNĐ)', stats.tienPhatDaThu, 'Tổng hợp từ các phiếu trả'],
      ['Tiền phạt tạm tính phiếu quá hạn (VNĐ)', stats.tienPhatTamTinh, 'Đơn giá 5.000 VNĐ / ngày trễ / quyển'],
    ];
    activityRows.forEach((row, index) => this.#putRow(ws, 6 + index, row, { 2: 'right' }, [2]));

    this.#styleSection(ws, 17, 3, '2. QUY MÔ DANH MỤC THƯ VIỆN');
    this.#putRow(ws, 18, ['Chỉ tiêu', 'Giá trị', 'Ghi chú']);
    this.#styleHeaderRow(ws, 18, 3);

    const catalogRows = [
      ['Tổng số đầu sách', stats.tongDauSach, 'Đầu sách hiện có trong danh mục'],
      ['Tổng số bản sách tồn kho', stats.tongSoQuyen, 'Tổng SoQuyen'],
      ['Tổng giá trị sách tồn kho (VNĐ)', stats.tongGiaTri, 'Tổng (Đơn giá × Số lượng hiện có)'],
      ['Tổng số tác giả', stats.tongTacGia, ''],
      ['Tổng số thể loại', stats.tongTheLoai, ''],
      ['Tổng số nhà xuất bản', stats.tongNXB, ''],
      ['Tổng số độc giả', stats.tongDocGia, ''],
      ['Tổng số nhân viên', stats.tongNhanVien, ''],
    ];
    catalogRows.forEach((row, index) => this.#putRow(ws, 19 + index, row, { 2: 'right' }, [2]));

    this.#styleSection(ws, 28, 3, `3. THỐNG KÊ LƯỢT MƯỢN THEO THÁNG (NĂM ${stats.currentYear})`);
    this.#putRow(ws, 29, ['Tháng', 'Số phiếu mượn', 'Số quyển sách mượn']);
    this.#styleHeaderRow(ws, 29, 3);
    stats.monthly.forEach((item, index) => {
      this.#putRow(ws, 30 + index, [`Tháng ${index + 1}`, item.soPhieu, item.soQuyen], { 2: 'right', 3: 'right' }, [2, 3]);
    });
    const totalRow = 42;
    this.#putRow(ws, totalRow, [
      'Tổng cả năm',
      stats.monthly.reduce((sum, m) => sum + m.soPhieu, 0),
      stats.monthly.reduce((sum, m) => sum + m.soQuyen, 0),
    ], { 2: 'right', 3: 'right' }, [2, 3]);
    this.#styleTotalRow(ws, totalRow, 3);
    [2, 3].forEach(col => {
      ws.getCell(totalRow, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });

    return ws;
  }

  // ---------- Sheet 2: PhieuChuaTra_QuaHan ----------
  #createUnreturnedSheet(wb, data, timestamp) {
    const ws = wb.addWorksheet('PhieuChuaTra_QuaHan');
    this.#setWidths(ws, [12, 13, 19, 16, 31, 42, 11, 13, 13, 14, 18, 27]);
    this.#freezeHeader(ws);
    this.#styleTitle(ws, 1, 12, 'DANH SÁCH PHIẾU CHƯA TRẢ & QUÁ HẠN');

    const records = data.borrows
      .filter(b => ACTIVE_STATUSES.includes(String(b.trangThai || '').toLowerCase()))
      .sort((a, b) => b.maPhieu - a.maPhieu);
    this.#styleSubtitle(ws, 2, 12, `Ngày xuất: ${timestamp} | Tổng số phiếu chưa trả: ${records.length}`);
    this.#putRow(ws, 4, [
      'Mã phiếu', 'Mã độc giả', 'Tên độc giả', 'Số điện thoại', 'Email', 'Sách đang mượn',
      'Tổng SL', 'Ngày mượn', 'Hạn trả', 'Tình trạng', 'Số ngày quá hạn', 'Tiền phạt tạm tính (VNĐ)',
    ]);
    this.#styleHeaderRow(ws, 4, 12);

    records.forEach((record, index) => {
      const row = 5 + index;
      const overdue = record.daysOverdue > 0 || String(record.trangThai || '').toLowerCase() === 'quá hạn';
      this.#putRow(ws, row, [
        record.maPhieu,
        record.maDocGia,
        record.tenDocGia,
        record.dienThoaiDocGia,
        record.emailDocGia,
        `${record.tenSach} × ${number(record.soLuong || 1)}`,
        number(record.soLuong || 1),
        formatDate(record.ngayMuon),
        formatDate(record.ngayTra),
        overdue ? 'Quá hạn' : 'Còn hạn',
        record.daysOverdue,
        record.tienPhatTamTinh,
      ], { 1: 'center', 2: 'center', 4: 'center', 7: 'center', 8: 'center', 9: 'center', 10: 'center', 11: 'center' }, [7, 11, 12]);
      ws.getCell(row, 1).numFmt = '0';
      if (overdue) {
        [10, 12].forEach(col => {
          ws.getCell(row, col).font = { name: FONT, size: 10.5, bold: true, color: { argb: 'FF9C2A2A' } };
        });
      }
    });

    const totalRow = 5 + records.length;
    this.#putRow(ws, totalRow, [
      'Tổng cộng', '', `${records.length} phiếu`, '', '', '',
      records.reduce((sum, r) => sum + number(r.soLuong || 1), 0), '', '', '', '',
      records.reduce((sum, r) => sum + number(r.tienPhatTamTinh), 0),
    ], { 1: 'center', 7: 'center' }, [7, 12]);
    this.#styleTotalRow(ws, totalRow, 12);
    [7, 12].forEach(col => {
      ws.getCell(totalRow, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });
    return ws;
  }

  // ---------- Sheet 3: LichSuMuonTra ----------
  #createHistorySheet(wb, data, timestamp) {
    const ws = wb.addWorksheet('LichSuMuonTra');
    this.#setWidths(ws, [12, 13, 19, 11, 38, 19, 22, 11, 13, 13, 19, 17, 25]);
    this.#freezeHeader(ws);
    this.#styleTitle(ws, 1, 13, 'CHI TIẾT LỊCH SỬ MƯỢN - TRẢ SÁCH');

    const records = [...data.borrows].sort((a, b) => b.maPhieu - a.maPhieu);
    this.#styleSubtitle(ws, 2, 13, `Ngày xuất: ${timestamp} | Tổng số dòng chi tiết: ${records.length}`);
    this.#putRow(ws, 4, [
      'Mã phiếu', 'Mã độc giả', 'Tên độc giả', 'Mã sách', 'Tên sách', 'Tác giả', 'Thể loại',
      'Số lượng', 'Ngày mượn', 'Hạn trả', 'Ngày trả thực tế', 'Trạng thái phiếu', 'Tiền phạt đã thu (VNĐ)',
    ]);
    this.#styleHeaderRow(ws, 4, 13);

    records.forEach((record, index) => {
      this.#putRow(ws, 5 + index, [
        record.maPhieu,
        record.maDocGia,
        record.tenDocGia,
        record.maSach,
        record.tenSach,
        record.tacGia,
        record.theLoai,
        number(record.soLuong || 1),
        formatDate(record.ngayMuon),
        formatDate(record.ngayTra),
        formatDate(record.ngayTraThucTe) || '—',
        titleStatus(record.trangThai),
        number(record.tienPhat),
      ], { 1: 'center', 2: 'center', 4: 'center', 7: 'center', 8: 'center', 9: 'center', 10: 'center', 11: 'center', 12: 'center' }, [1, 8, 13]);
    });

    const totalRow = 5 + records.length;
    this.#putRow(ws, totalRow, [
      'Tổng cộng', '', '', '', `${records.length} lượt chi tiết`, '', '',
      records.reduce((sum, r) => sum + number(r.soLuong || 1), 0), '', '', '', '',
      records.reduce((sum, r) => sum + number(r.tienPhat), 0),
    ], { 1: 'center', 8: 'center' }, [8, 13]);
    this.#styleTotalRow(ws, totalRow, 13);
    [8, 13].forEach(col => {
      ws.getCell(totalRow, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });
    return ws;
  }

  // ---------- Sheet 4: KhoSach ----------
  #createInventorySheet(wb, data, timestamp) {
    const ws = wb.addWorksheet('KhoSach');
    this.#setWidths(ws, [12, 38, 22, 20, 31, 11, 13, 16, 19, 24, 20]);
    this.#freezeHeader(ws);
    this.#styleTitle(ws, 1, 11, 'DANH MỤC & TỒN KHO SÁCH THƯ VIỆN');

    const books = [...data.saches].sort((a, b) => {
      const ma = String(a.MaSach || '');
      const mb = String(b.MaSach || '');
      return ma.localeCompare(mb, 'vi', { numeric: true });
    });
    this.#styleSubtitle(ws, 2, 11, `Ngày xuất: ${timestamp} | Tổng số đầu sách: ${books.length}`);
    this.#putRow(ws, 4, [
      'Mã sách', 'Tên sách', 'Tác giả', 'Thể loại', 'Nhà xuất bản', 'Năm XB', 'Nguồn gốc',
      'Đơn giá (VNĐ)', 'Số lượng hiện có', 'Giá trị tồn kho (VNĐ)', 'Tổng lượt đã mượn',
    ]);
    this.#styleHeaderRow(ws, 4, 11);

    books.forEach((book, index) => {
      const soQuyen = number(book.SoQuyen);
      const donGia = number(book.DonGia);
      this.#putRow(ws, 5 + index, [
        book.MaSach || '',
        book.TenSach || '',
        book.TacGia || '',
        book.TheLoai || '',
        data.nxbByMa.get(String(book.MaNXB || '')) || book.TenNXB || '',
        book.NamXuatBan || '',
        book.NgonNgu || '—',
        donGia,
        soQuyen,
        donGia * soQuyen,
        number(book.soLanMuon),
      ], { 1: 'center', 6: 'center', 7: 'center', 9: 'center', 11: 'center' }, [8, 9, 10, 11]);
    });

    const totalRow = 5 + books.length;
    this.#putRow(ws, totalRow, [
      'Tổng cộng', `${books.length} đầu sách`, '', '', '', '', '', '',
      books.reduce((sum, b) => sum + number(b.SoQuyen), 0),
      books.reduce((sum, b) => sum + number(b.DonGia) * number(b.SoQuyen), 0),
      books.reduce((sum, b) => sum + number(b.soLanMuon), 0),
    ], { 1: 'center', 9: 'center' }, [9, 10, 11]);
    this.#styleTotalRow(ws, totalRow, 11);
    [9, 10, 11].forEach(col => {
      ws.getCell(totalRow, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });
    return ws;
  }

  // ---------- Sheet 5: DocGia ----------
  #createReadersSheet(wb, data, timestamp) {
    const ws = wb.addWorksheet('DocGia');
    this.#setWidths(ws, [13, 29, 12, 13, 16, 38, 15, 21, 17, 23]);
    this.#freezeHeader(ws);
    this.#styleTitle(ws, 1, 10, 'DANH SÁCH & HOẠT ĐỘNG ĐỘC GIẢ');
    this.#styleSubtitle(ws, 2, 10, `Ngày xuất: ${timestamp} | Tổng số độc giả: ${data.docGias.length}`);
    this.#putRow(ws, 4, [
      'Mã độc giả', 'Họ và tên', 'Giới tính', 'Ngày sinh', 'Số điện thoại', 'Email',
      'Địa chỉ', 'Tổng phiếu đã mượn', 'Sách đang mượn', 'Tổng tiền phạt (VNĐ)',
    ]);
    this.#styleHeaderRow(ws, 4, 10);

    const readers = [...data.docGias].sort((a, b) => {
      const ma = String(a.MaDocGia || '');
      const mb = String(b.MaDocGia || '');
      return ma.localeCompare(mb, 'vi', { numeric: true });
    });

    readers.forEach((reader, index) => {
      const readerId = displayId(reader._id);
      const readerBorrows = data.borrows.filter(b => displayId(b.docGiaId) === readerId);
      const fullName = `${reader.HoLot || reader.HOLOT || ''} ${reader.Ten || reader.TEN || ''}`.trim();
      this.#putRow(ws, 5 + index, [
        reader.MaDocGia || index + 1,
        fullName || reader.Email || '',
        reader.Phai || '',
        formatDate(reader.NgaySinh),
        reader.DienThoai || '',
        reader.Email || '',
        reader.DiaChi || '',
        readerBorrows.length,
        readerBorrows
          .filter(b => ACTIVE_STATUSES.includes(String(b.trangThai || '').toLowerCase()))
          .reduce((sum, b) => sum + number(b.soLuong || 1), 0),
        readerBorrows.reduce((sum, b) => sum + number(b.tienPhat), 0),
      ], { 1: 'center', 3: 'center', 4: 'center', 5: 'center', 8: 'center', 9: 'center' }, [8, 9, 10]);
    });

    const totalRow = 5 + readers.length;
    this.#putRow(ws, totalRow, [
      'Tổng cộng', `${readers.length} độc giả`, '', '', '', '', '',
      data.borrows.length,
      data.borrows.filter(b => ACTIVE_STATUSES.includes(String(b.trangThai || '').toLowerCase())).reduce((sum, b) => sum + number(b.soLuong || 1), 0),
      data.borrows.reduce((sum, b) => sum + number(b.tienPhat), 0),
    ], { 1: 'center', 8: 'center' }, [8, 9, 10]);
    this.#styleTotalRow(ws, totalRow, 10);
    [8, 9, 10].forEach(col => {
      ws.getCell(totalRow, col).alignment = { vertical: 'middle', horizontal: 'right' };
    });
    return ws;
  }

  // ---------- Sheet 6: DanhMucHeThong ----------
  #createCatalogSheet(wb, data, timestamp) {
    const ws = wb.addWorksheet('DanhMucHeThong');
    this.#setWidths(ws, [14, 32, 24, 32, 16]);
    this.#styleTitle(ws, 1, 5, 'DANH MỤC HỆ THỐNG (TÁC GIẢ, THỂ LOẠI, NXB, NHÂN VIÊN)');
    this.#styleSubtitle(ws, 2, 5, `Ngày xuất: ${timestamp}`);

    // MongoDB không có collection Tác giả / Thể loại: suy từ các giá trị distinct trên SACH.
    const countByField = field => {
      const counts = new Map();
      data.saches.forEach(sach => {
        const key = String(sach[field] || '').trim();
        if (!key) return;
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], 'vi'));
    };

    let row = 4;
    this.#styleSection(ws, row, 5, `1. TÁC GIẢ (${countByField('TacGia').length})`);
    row += 1;
    this.#putRow(ws, row, ['Mã tác giả', 'Tên tác giả', 'Số điện thoại', 'Địa chỉ', 'Số đầu sách']);
    this.#styleHeaderRow(ws, row, 5);
    row += 1;
    countByField('TacGia').forEach(([name, count], index) => {
      this.#putRow(ws, row, [index + 1, name, '—', '—', count], { 1: 'center', 5: 'center' }, [1, 5]);
      row += 1;
    });

    row += 1;
    const categories = countByField('TheLoai');
    this.#styleSection(ws, row, 3, `2. THỂ LOẠI (${categories.length})`);
    row += 1;
    this.#putRow(ws, row, ['Mã thể loại', 'Tên thể loại', 'Số đầu sách']);
    this.#styleHeaderRow(ws, row, 3);
    row += 1;
    categories.forEach(([name, count], index) => {
      this.#putRow(ws, row, [index + 1, name, count], { 1: 'center', 3: 'center' }, [1, 3]);
      row += 1;
    });

    row += 1;
    const publishers = [...data.nhaXuatBans].sort((a, b) =>
      String(a.MaNXB || '').localeCompare(String(b.MaNXB || ''), 'vi', { numeric: true }));
    this.#styleSection(ws, row, 4, `3. NHÀ XUẤT BẢN (${publishers.length})`);
    row += 1;
    this.#putRow(ws, row, ['Mã NXB', 'Tên nhà xuất bản', 'Địa chỉ', 'Số đầu sách']);
    this.#styleHeaderRow(ws, row, 4);
    row += 1;
    publishers.forEach(nxb => {
      const key = String(nxb.MaNXB || '');
      const count = data.saches.filter(s => String(s.MaNXB || '') === key).length;
      this.#putRow(ws, row, [nxb.MaNXB || '', nxb.TenNXB || '', nxb.DiaChi || '', count], { 1: 'center', 4: 'center' }, [4]);
      row += 1;
    });

    row += 1;
    this.#styleSection(ws, row, 5, `4. NHÂN VIÊN (${data.nhanViens.length})`);
    row += 1;
    this.#putRow(ws, row, ['MSNV', 'Họ tên nhân viên', 'Chức vụ', 'Số điện thoại', 'Địa chỉ']);
    this.#styleHeaderRow(ws, row, 5);
    row += 1;
    data.nhanViens.forEach(nv => {
      this.#putRow(ws, row, [
        nv.MSNV || '',
        nv.HoTenNV || `${nv.HOLOT || ''} ${nv.TEN || ''}`.trim(),
        nv.ChucVu || nv.Chucvu || '',
        nv.SoDienThoai || nv.SODIENTHOAI || '',
        nv.Diachi || nv.DiaChi || '',
      ], { 1: 'center', 4: 'center' });
      row += 1;
    });
    return ws;
  }

  // ---------- Public API ----------
  async exportToExcel() {
    try {
      const now = new Date();
      const timestamp = formatDateTime(now);
      let exporter = 'Admin';
      try {
        const localUser = JSON.parse(localStorage.getItem('user') || '{}');
        exporter = localUser.HoTenNV || localUser.MSNV || localUser.Email || 'Admin';
      } catch (_) { /* giữ mặc định Admin */ }

      const data = await this.getAllData(now);
      const stats = this.#buildStats(data, now);

      const wb = new ExcelJS.Workbook();
      wb.properties.title = 'Báo Cáo Quản Lý Mượn Sách';
      wb.properties.subject = `Báo cáo hoạt động thư viện tháng ${stats.currentMonth}/${stats.currentYear}`;
      wb.properties.creator = exporter;

      this.#createOverviewSheet(wb, data, stats, now, exporter);
      this.#createUnreturnedSheet(wb, data, timestamp);
      this.#createHistorySheet(wb, data, timestamp);
      this.#createInventorySheet(wb, data, timestamp);
      this.#createReadersSheet(wb, data, timestamp);
      this.#createCatalogSheet(wb, data, timestamp);

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `BaoCao_ThuVien_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      return { success: true, message: 'Xuất báo cáo Excel thành công!' };
    } catch (error) {
      console.error('Lỗi khi xuất Excel:', error);
      throw new Error('Không thể xuất báo cáo Excel: ' + (error.message || 'Vui lòng thử lại'));
    }
  }
}

export default new ExportService();
