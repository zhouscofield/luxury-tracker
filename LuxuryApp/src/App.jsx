import { Plus, Trash2, Download, Calculator, TrendingUp, Package, Loader2, Save } from 'lucide-react';
import { signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query } from "firebase/firestore";

// ------------------------------------------------------------------
// ★★★ 关键点：这里引入了您旁边那个 firebaseConfig.js 文件 ★★★
import { auth, db } from './firebaseConfig';
// ------------------------------------------------------------------

export default function LuxuryTracker() {
const [user, setUser] = useState(null);
const [items, setItems] = useState([]);
const [loading, setLoading] = useState(true);
const [errorMsg, setErrorMsg] = useState('');

// 表单输入状态
const [newItem, setNewItem] = useState({
buyDate: new Date().toISOString().split('T')[0],
name: '',
buyPrice: '',
note: ''
});

// 1. 处理用户登录
useEffect(() => {
const initAuth = async () => {
try {
// 使用匿名登录（简单方便）
await signInAnonymously(auth);
} catch (error) {
console.error("Auth error:", error);
setErrorMsg("登录服务连接失败，请刷新重试");
}
};
initAuth();

const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
  setUser(currentUser);
});
return () => unsubscribe();


}, []);

// 2. 监听云端数据变化
useEffect(() => {
if (!user) return;

// 连接数据库：users -> 用户ID -> luxury_items
// 这是一个标准的 Firebase 路径
const q = query(collection(db, 'users', user.uid, 'luxury_items'));

const unsubscribe = onSnapshot(q, (snapshot) => {
  const data = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
  
  // 按购买日期倒序（最近的在上面）
  data.sort((a, b) => new Date(b.buyDate) - new Date(a.buyDate));
  
  setItems(data);
  setLoading(false);
}, (error) => {
  console.error("Firestore error:", error);
  setErrorMsg("数据加载失败");
  setLoading(false);
});

return () => unsubscribe();


}, [user]);

// 添加新商品
const handleAddItem = async (e) => {
e.preventDefault();
if (!newItem.name || !newItem.buyPrice) return;
if (!user) return;

try {
  await addDoc(collection(db, 'users', user.uid, 'luxury_items'), {
    ...newItem,
    buyPrice: parseFloat(newItem.buyPrice),
    sellDate: '',
    sellPrice: '',
    isSold: false,
    createdAt: new Date().toISOString()
  });

  // 重置表单
  setNewItem({
    buyDate: new Date().toISOString().split('T')[0],
    name: '',
    buyPrice: '',
    note: ''
  });
} catch (err) {
  console.error("Add error:", err);
  alert("保存失败，请重试");
}


};

// 更新商品信息 (自动保存)
const handleUpdateItem = async (id, field, value) => {
if (!user) return;
try {
const itemRef = doc(db, 'users', user.uid, 'luxury_items', id);
const updates = { [field]: value };

  // 智能逻辑：如果填了卖出价，自动标记已售出并填日期
  if (field === 'sellPrice') {
     if (value !== '') {
        updates.isSold = true;
        // 只有当原来没有卖出日期时，才自动填今天
        const currentItem = items.find(i => i.id === id);
        if (!currentItem.sellDate) {
          updates.sellDate = new Date().toISOString().split('T')[0];
        }
     } else {
        updates.isSold = false;
     }
  }
  await updateDoc(itemRef, updates);
} catch (err) { console.error(err); }


};

// 删除商品
const handleDelete = async (id) => {
if (confirm('确定要删除这条记录吗？')) {
try {
await deleteDoc(doc(db, 'users', user.uid, 'luxury_items', id));
} catch (err) { alert("删除失败"); }
}
};

// 导出 Excel (CSV)
const exportToCSV = () => {
const headers = ['回收日期', '商品名称', '回收金额', '售出日期', '售出金额', '利润', '备注'];
const csvContent = [
headers.join(','),
...items.map(item => {
const profit = item.sellPrice ? (item.sellPrice - item.buyPrice).toFixed(2) : 0;
return [
item.buyDate,
"${item.name}",
item.buyPrice,
item.sellDate || '-',
item.sellPrice || '-',
profit,
"${item.note || ''}"
].join(',');
})
].join('\n');

const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const link = document.createElement('a');
link.href = url;
link.setAttribute('download', `奢侈品记账表_${new Date().toISOString().split('T')[0]}.csv`);
document.body.appendChild(link);
link.click();


};

// 统计数据
const stats = useMemo(() => {
const currentMonth = new Date().toISOString().slice(0, 7);
let totalStockCost = 0;
let monthProfit = 0;
let totalProfit = 0;
let soldCountMonth = 0;

items.forEach(item => {
  // 计算库存成本
  if (!item.sellPrice && !item.isSold) {
    totalStockCost += Number(item.buyPrice) || 0;
  }
  // 计算利润
  if (item.sellPrice) {
    const profit = Number(item.sellPrice) - Number(item.buyPrice);
    totalProfit += profit;
    if (item.sellDate && item.sellDate.startsWith(currentMonth)) {
      monthProfit += profit;
      soldCountMonth += 1;
    }
  }
});
return { totalStockCost, monthProfit, totalProfit, soldCountMonth };


}, [items]);

if (loading) return (
<div className="min-h-screen flex items-center justify-center text-gray-500">
<Loader2 className="animate-spin mr-2" /> 正在连接数据库...
</div>
);

return (
<div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-gray-800">
<div className="max-w-6xl mx-auto">
<div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
<div>
<h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
<Package className="text-yellow-600" />
中古奢侈品回收记账
</h1>
</div>
<button onClick={exportToCSV} className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow">
<Download size={18} /> 导出 Excel
</button>
</div>

    {errorMsg && <div className="bg-red-100 text-red-700 p-4 rounded mb-4">{errorMsg}</div>}

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
        <div className="flex items-center gap-2 text-gray-500 mb-2"><TrendingUp size={20} className="text-red-500"/> 本月净利</div>
        <div className="text-3xl font-bold">¥{stats.monthProfit.toLocaleString()}</div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
         <div className="flex items-center gap-2 text-gray-500 mb-2"><Calculator size={20} className="text-blue-500"/> 总利润</div>
         <div className="text-3xl font-bold">¥{stats.totalProfit.toLocaleString()}</div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
         <div className="flex items-center gap-2 text-gray-500 mb-2"><Package size={20} className="text-yellow-500"/> 库存成本</div>
         <div className="text-3xl font-bold">¥{stats.totalStockCost.toLocaleString()}</div>
      </div>
    </div>

    <div className="bg-white p-6 rounded-xl shadow border border-gray-100 mb-8">
      <form onSubmit={handleAddItem} className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-2">
          <label className="text-xs text-gray-500 block mb-1">日期</label>
          <input type="date" required value={newItem.buyDate} onChange={e=>setNewItem({...newItem, buyDate:e.target.value})} className="w-full border p-2 rounded"/>
        </div>
        <div className="md:col-span-4">
          <label className="text-xs text-gray-500 block mb-1">名称</label>
          <input type="text" required placeholder="如：LV Neverfull" value={newItem.name} onChange={e=>setNewItem({...newItem, name:e.target.value})} className="w-full border p-2 rounded"/>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs text-gray-500 block mb-1">成本</label>
          <input type="number" required placeholder="0" value={newItem.buyPrice} onChange={e=>setNewItem({...newItem, buyPrice:e.target.value})} className="w-full border p-2 rounded"/>
        </div>
        <div className="md:col-span-3">
          <label className="text-xs text-gray-500 block mb-1">备注</label>
          <input type="text" value={newItem.note} onChange={e=>setNewItem({...newItem, note:e.target.value})} className="w-full border p-2 rounded"/>
        </div>
        <div className="md:col-span-1 flex items-end">
          <button type="submit" className="w-full bg-black text-white h-[42px] rounded flex items-center justify-center"><Plus size={20}/></button>
        </div>
      </form>
    </div>

    <div className="bg-white rounded-xl shadow border border-gray-100 overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 border-b">
          <tr>
            <th className="p-4">日期</th><th className="p-4">商品</th><th className="p-4">成本</th>
            <th className="p-4">售出日</th><th className="p-4">售价</th><th className="p-4">利润</th><th className="p-4"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map(item => (
            <tr key={item.id} className="hover:bg-gray-50">
              <td className="p-4">{item.buyDate}</td>
              <td className="p-4 font-medium">{item.name}<div className="text-xs text-gray-400">{item.note}</div></td>
              <td className="p-4">¥{item.buyPrice}</td>
              <td className="p-4"><input type="date" className="bg-transparent w-32 outline-none border-b border-dashed" value={item.sellDate||''} onChange={e=>handleUpdateItem(item.id,'sellDate',e.target.value)}/></td>
              <td className="p-4">¥<input type="number" className="bg-transparent w-20 outline-none border-b border-dashed font-medium" placeholder="-" value={item.sellPrice} onChange={e=>handleUpdateItem(item.id,'sellPrice',e.target.value)}/></td>
              <td className="p-4 font-bold text-xs">{item.sellPrice ? <span className={item.sellPrice-item.buyPrice>0?'text-green-600':'text-red-600'}>{(item.sellPrice-item.buyPrice).toLocaleString()}</span> : '-'}</td>
              <td className="p-4"><button onClick={()=>handleDelete(item.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={16}/></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
</div>


);
}