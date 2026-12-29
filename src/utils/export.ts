import { CATEGORY_MAP } from '../constants';
import type { BudgetLimit, FamilyWorkspace, TransactionRecord } from '../types';
import { formatDateVN, formatVND } from './format';

export async function exportToExcel(
  transactions: TransactionRecord[],
  budgets: BudgetLimit[],
  family: FamilyWorkspace,
  periodLabel: string,
): Promise<void> {
  const XLSX = await import('xlsx');
  const txRows = transactions.map((tx, idx) => ({
    STT: idx + 1,
    Ngày: formatDateVN(tx.date),
    Loại: tx.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
    'Danh mục': CATEGORY_MAP[tx.category]?.label ?? tx.category,
    'Nội dung': tx.title,
    'Số tiền (VND)': tx.amount,
    'Cửa hàng': tx.receiptMerchant || '',
    'Thành viên': tx.memberName,
    Nguồn: tx.source === 'ai_scan' ? 'Quét AI' : 'Nhập tay',
    'Ghi chú': tx.note || '',
  }));

  const categoryTotals: Record<string, number> = {};
  for (const tx of transactions) {
    if (tx.type === 'expense') {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    }
  }

  const budgetRows = budgets.map((b) => {
    const spent = categoryTotals[b.category] || 0;
    const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
    return {
      'Danh mục': CATEGORY_MAP[b.category]?.label ?? b.category,
      'Đã chi (VND)': spent,
      'Ngân sách tháng (VND)': b.limitAmount,
      'Tỷ lệ (%)': `${pct}%`,
      'Ngưỡng cảnh báo (%)': `${b.alertThreshold}%`,
      'Trạng thái':
        b.limitAmount > 0 && spent > b.limitAmount
          ? 'Vượt ngân sách'
          : b.limitAmount > 0 && pct >= b.alertThreshold
            ? 'Sắp chạm trần'
            : 'An toàn',
    };
  });

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const summaryRows = [
    { 'Chỉ số': 'Ứng dụng', 'Giá trị': 'Ting Ting — by EmMay JSC' },
    { 'Chỉ số': 'Gia đình', 'Giá trị': family.name },
    { 'Chỉ số': 'Kỳ báo cáo', 'Giá trị': periodLabel },
    { 'Chỉ số': 'Tổng thu nhập (VND)', 'Giá trị': totalIncome },
    { 'Chỉ số': 'Tổng chi tiêu (VND)', 'Giá trị': totalExpense },
    { 'Chỉ số': 'Còn lại / Chênh lệch (VND)', 'Giá trị': totalIncome - totalExpense },
    { 'Chỉ số': 'Số giao dịch', 'Giá trị': transactions.length },
  ];

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  const wsTx = XLSX.utils.json_to_sheet(txRows.length ? txRows : [{ 'Thông báo': 'Chưa có giao dịch trong kỳ này' }]);
  const wsBudget = XLSX.utils.json_to_sheet(budgetRows);

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong quan');
  XLSX.utils.book_append_sheet(wb, wsTx, 'Chi tiet giao dich');
  XLSX.utils.book_append_sheet(wb, wsBudget, 'Ngan sach danh muc');

  const safeDate = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `TingTing-BaoCao-${safeDate}.xlsx`);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function exportToPDF(
  transactions: TransactionRecord[],
  budgets: BudgetLimit[],
  family: FamilyWorkspace,
  periodLabel: string,
): Promise<void> {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const catMap: Record<string, number> = {};
  transactions.forEach((tx) => {
    if (tx.type === 'expense') catMap[tx.category] = (catMap[tx.category] || 0) + tx.amount;
  });

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.padding = '36px';
  container.style.background = '#FFFFFF';
  container.style.color = '#1C1917';
  container.style.fontFamily = "'Plus Jakarta Sans', system-ui, sans-serif";

  const budgetRowsHtml = budgets
    .filter((b) => (catMap[b.category] || 0) > 0 || b.limitAmount > 0)
    .slice(0, 10)
    .map((b) => {
      const spent = catMap[b.category] || 0;
      const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
      const status =
        b.limitAmount > 0 && spent > b.limitAmount
          ? 'Vượt mức'
          : b.limitAmount > 0 && pct >= b.alertThreshold
            ? 'Cảnh báo'
            : 'Ổn định';
      return `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #E7E5E4;">${escapeHtml(CATEGORY_MAP[b.category]?.label ?? b.category)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #E7E5E4;text-align:right;font-variant-numeric:tabular-nums;">${formatVND(spent)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #E7E5E4;text-align:right;font-variant-numeric:tabular-nums;">${formatVND(b.limitAmount)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #E7E5E4;text-align:right;">${pct}% · ${status}</td>
        </tr>`;
    })
    .join('');

  const txRowsHtml = transactions
    .slice(0, 40)
    .map(
      (tx) => `
      <tr>
        <td style="padding:7px 10px;border-bottom:1px solid #F5F5F4;white-space:nowrap;">${formatDateVN(tx.date)}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #F5F5F4;">${escapeHtml(tx.title)}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #F5F5F4;">${escapeHtml(CATEGORY_MAP[tx.category]?.label ?? tx.category)}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #F5F5F4;">${escapeHtml(tx.memberName)}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #F5F5F4;text-align:right;font-weight:600;color:${tx.type === 'income' ? '#059669' : '#EA580C'};white-space:nowrap;">${tx.type === 'income' ? '+' : '-'}${formatVND(tx.amount)}</td>
      </tr>`,
    )
    .join('');

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #F97316;padding-bottom:16px;margin-bottom:20px;">
      <div>
        <div style="font-size:26px;font-weight:800;color:#1C1917;letter-spacing:-0.02em;">Ting <span style="color:#F97316;">Ting</span></div>
        <div style="font-size:12px;color:#57534E;margin-top:2px;">Báo cáo chi tiêu gia đình · Phát triển bởi EmMay JSC</div>
      </div>
      <div style="text-align:right;font-size:12px;color:#57534E;">
        <div style="font-weight:700;color:#1C1917;">${escapeHtml(family.name)}</div>
        <div>Kỳ báo cáo: ${escapeHtml(periodLabel)}</div>
        <div>Ngày xuất: ${formatDateVN(new Date().toISOString().slice(0, 10))}</div>
      </div>
    </div>

    <div style="display:flex;gap:12px;margin-bottom:22px;">
      <div style="flex:1;padding:14px;border-radius:12px;background:#ECFDF5;border:1px solid #A7F3D0;">
        <div style="font-size:11px;color:#065F46;font-weight:600;">Tổng thu nhập</div>
        <div style="font-size:18px;font-weight:800;color:#047857;margin-top:4px;">${formatVND(totalIncome)}</div>
      </div>
      <div style="flex:1;padding:14px;border-radius:12px;background:#FFF7ED;border:1px solid #FED7AA;">
        <div style="font-size:11px;color:#9A3412;font-weight:600;">Tổng chi tiêu</div>
        <div style="font-size:18px;font-weight:800;color:#EA580C;margin-top:4px;">${formatVND(totalExpense)}</div>
      </div>
      <div style="flex:1;padding:14px;border-radius:12px;background:#F5F5F4;border:1px solid #E7E5E4;">
        <div style="font-size:11px;color:#44403C;font-weight:600;">Chênh lệch</div>
        <div style="font-size:18px;font-weight:800;color:#1C1917;margin-top:4px;">${formatVND(totalIncome - totalExpense)}</div>
      </div>
    </div>

    <div style="font-size:14px;font-weight:700;margin-bottom:8px;color:#1C1917;">Tổng hợp theo danh mục & ngân sách</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:22px;">
      <thead>
        <tr style="background:#F5F5F4;text-align:left;color:#44403C;">
          <th style="padding:8px 10px;">Danh mục</th>
          <th style="padding:8px 10px;text-align:right;">Đã chi</th>
          <th style="padding:8px 10px;text-align:right;">Ngân sách</th>
          <th style="padding:8px 10px;text-align:right;">Tỷ lệ</th>
        </tr>
      </thead>
      <tbody>${budgetRowsHtml}</tbody>
    </table>

    <div style="font-size:14px;font-weight:700;margin-bottom:8px;color:#1C1917;">Chi tiết giao dịch (${transactions.length > 40 ? '40 gần nhất' : transactions.length})</div>
    <table style="width:100%;border-collapse:collapse;font-size:11px;">
      <thead>
        <tr style="background:#F5F5F4;text-align:left;color:#44403C;">
          <th style="padding:7px 10px;">Ngày</th>
          <th style="padding:7px 10px;">Nội dung</th>
          <th style="padding:7px 10px;">Danh mục</th>
          <th style="padding:7px 10px;">Thành viên</th>
          <th style="padding:7px 10px;text-align:right;">Số tiền</th>
        </tr>
      </thead>
      <tbody>${txRowsHtml || '<tr><td colspan="5" style="padding:12px;text-align:center;color:#78716C;">Chưa có giao dịch</td></tr>'}</tbody>
    </table>
  `;

  document.body.appendChild(container);
  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#FFFFFF' });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const safeDate = new Date().toISOString().slice(0, 10);
    pdf.save(`TingTing-BaoCao-${safeDate}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

export function exportBackupJSON(
  family: FamilyWorkspace,
  transactions: TransactionRecord[],
  budgets: BudgetLimit[],
): void {
  const payload = {
    app: 'Ting Ting - by EmMay JSC',
    exportedAt: new Date().toISOString(),
    family,
    budgets,
    transactions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `TingTing-SaoLuu-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
