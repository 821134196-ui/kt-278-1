import { addDays, addHours, generateDateRange, getDateKey, Granularity, formatDate, startOfDay } from './dateUtils';

export interface Floor {
  id: string;
  name: string;
  level: number;
  width: number;
  height: number;
}

export interface Zone {
  id: string;
  name: string;
  floorId: string;
}

export interface Shop {
  id: string;
  name: string;
  brand: string;
  category: string;
  subCategory: string;
  floorId: string;
  zoneId: string;
  area: number;
  x: number;
  y: number;
  w: number;
  h: number;
  status: 'open' | 'vacant' | 'renovation';
  employees: number;
}

export interface Lease {
  id: string;
  shopId: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositMonths: number;
}

export interface CameraTrafficRecord {
  timestamp: string;
  gateId: string;
  floorId: string;
  inCount: number;
  outCount: number;
}

export interface ShopTrafficRecord {
  timestamp: string;
  shopId: string;
  footfall: number;
  avgStayMinutes: number;
}

export interface POSRecord {
  timestamp: string;
  shopId: string;
  orderCount: number;
  salesAmount: number;
  refundsAmount: number;
}

export interface MotionRecord {
  timestamp: string;
  fromShopId: string;
  toShopId: string;
  count: number;
}

export interface Gate {
  id: string;
  name: string;
  floorId: string;
  type: 'entrance' | 'exit' | 'both';
  x: number;
  y: number;
}

const CATEGORIES = [
  { name: '时尚服饰', sub: ['男装', '女装', '童装', '内衣', '运动服', '鞋靴', '箱包'] },
  { name: '餐饮美食', sub: ['正餐', '快餐', '火锅', '奶茶饮品', '甜品烘焙', '日韩料理'] },
  { name: '生活零售', sub: ['超市', '便利店', '美妆护肤', '家居用品', '数码电子', '眼镜'] },
  { name: '休闲娱乐', sub: ['电影院', 'KTV', '电玩城', '健身房', '儿童乐园', '密室逃脱'] },
  { name: '教育培训', sub: ['英语培训', '艺术培训', '早教中心', '编程教育', '舞蹈培训'] },
];

const BRANDS: Record<string, string[]> = {
  '男装': ['海澜之家', '七匹狼', '利郎', '雅戈尔', '劲霸', '九牧王'],
  '女装': ['ONLY', 'VERO MODA', 'ZARA', 'H&M', '优衣库', '太平鸟', '欧时力'],
  '童装': ['巴拉巴拉', '小猪班纳', '安奈儿', '迪士尼童装', 'Gap Kids'],
  '内衣': ['爱慕', '黛安芬', '曼妮芬', '安莉芳', '华歌尔'],
  '运动服': ['耐克', '阿迪达斯', '李宁', '安踏', 'FILA', 'PUMA'],
  '鞋靴': ['百丽', '思加图', '天美意', '他她', '耐克', '阿迪达斯'],
  '箱包': ['新秀丽', '美旅', 'Coach', 'MK', '稻草人'],
  '正餐': ['外婆家', '绿茶餐厅', '海底捞', '西贝莜面村', '探鱼', '太二酸菜鱼'],
  '快餐': ['麦当劳', '肯德基', '汉堡王', '真功夫', '德克士', '吉野家'],
  '火锅': ['海底捞', '呷哺呷哺', '小龙坎', '大龙燚', '巴奴毛肚'],
  '奶茶饮品': ['喜茶', '奈雪的茶', '蜜雪冰城', 'CoCo都可', '一点点', '茶百道'],
  '甜品烘焙': ['星巴克', 'DQ冰雪皇后', '哈根达斯', '好利来', '元祖', '85度C'],
  '日韩料理': ['寿司王子', '味千拉面', '一风堂', '吉野家', '韩宫宴', '新石器烤肉'],
  '超市': ['永辉超市', '家乐福', '沃尔玛', '大润发', '盒马鲜生'],
  '便利店': ['7-Eleven', '全家', '罗森', '便利蜂', '美宜佳'],
  '美妆护肤': ['丝芙兰', '屈臣氏', '万宁', '欧莱雅', '雅诗兰黛', '兰蔻'],
  '家居用品': ['无印良品', '名创优品', '宜家', 'NITORI', 'Miniso'],
  '数码电子': ['华为体验店', '小米之家', 'Apple Store', '京东之家', '苏宁'],
  '眼镜': ['宝岛眼镜', '大明眼镜', '木九十', 'aojo', '溥仪眼镜'],
  '电影院': ['万达影城', 'CGV影城', '博纳国际影城', '金逸影城', '中影国际'],
  'KTV': ['纯K', '米乐星', '好乐迪', '大歌星', '钱柜'],
  '电玩城': ['大玩家', '星际传奇', '反斗乐园', '汤姆熊', '天空之城'],
  '健身房': ['威尔士', '一兆韦德', '中健银座', '乐刻运动', '超级猩猩'],
  '儿童乐园': ['反斗城', '孩子王', '悠游堂', '莫莉幻想', '卡通尼乐园'],
  '密室逃脱': ['Xcape', 'TFS', '暴风岛', '屋有岛', '迷斯伍德'],
  '英语培训': ['英孚教育', '华尔街英语', '新东方', '韦博英语', '美联英语'],
  '艺术培训': ['杨梅红', '番茄田艺术', '夏加儿', '风车美术', '涂来涂去'],
  '早教中心': ['金宝贝', '美吉姆', '红黄蓝', '东方爱婴', '悦宝园'],
  '编程教育': ['编程猫', '童程童美', '极客晨星', 'VIPCODE', '小码王'],
  '舞蹈培训': ['灰姑娘', '舞蕾舞蹈', '天鹅湖畔', '爱跳舞蹈', '星城街舞'],
};

const FLOORS: Floor[] = [
  { id: 'F1', name: '1F 精品时尚', level: 1, width: 800, height: 600 },
  { id: 'F2', name: '2F 潮流服饰', level: 2, width: 800, height: 600 },
  { id: 'F3', name: '3F 亲子娱乐', level: 3, width: 800, height: 600 },
  { id: 'F4', name: '4F 餐饮美食', level: 4, width: 800, height: 600 },
  { id: 'B1', name: 'B1 生活超市', level: -1, width: 800, height: 600 },
];

const ZONES: Zone[] = [
  { id: 'F1-A', name: '中庭区', floorId: 'F1' },
  { id: 'F1-B', name: '东门区', floorId: 'F1' },
  { id: 'F1-C', name: '西门区', floorId: 'F1' },
  { id: 'F2-A', name: '北区', floorId: 'F2' },
  { id: 'F2-B', name: '南区', floorId: 'F2' },
  { id: 'F3-A', name: '儿童区', floorId: 'F3' },
  { id: 'F3-B', name: '娱乐区', floorId: 'F3' },
  { id: 'F4-A', name: '餐饮A区', floorId: 'F4' },
  { id: 'F4-B', name: '餐饮B区', floorId: 'F4' },
  { id: 'B1-A', name: '超市区', floorId: 'B1' },
  { id: 'B1-B', name: '美妆区', floorId: 'B1' },
];

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function getFloors(): Floor[] {
  return FLOORS;
}

export function getZones(): Zone[] {
  return ZONES;
}

export function getGates(): Gate[] {
  return [
    { id: 'G1', name: '正门入口', floorId: 'F1', type: 'both', x: 380, y: 580 },
    { id: 'G2', name: '东门', floorId: 'F1', type: 'both', x: 20, y: 300 },
    { id: 'G3', name: '西门', floorId: 'F1', type: 'both', x: 760, y: 300 },
    { id: 'G4', name: '北门', floorId: 'F1', type: 'both', x: 380, y: 20 },
    { id: 'G5', name: '地铁入口', floorId: 'B1', type: 'entrance', x: 400, y: 20 },
  ];
}

export function getShops(): Shop[] {
  const rnd = seededRandom(42);
  const shops: Shop[] = [];
  let idCounter = 1;

  FLOORS.forEach((floor) => {
    const floorZones = ZONES.filter((z) => z.floorId === floor.id);
    const catMapping: Record<string, string[]> = {
      'F1': ['时尚服饰', '美妆护肤', '生活零售', '眼镜'],
      'F2': ['时尚服饰', '数码电子', '生活零售'],
      'F3': ['休闲娱乐', '教育培训', '童装'],
      'F4': ['餐饮美食'],
      'B1': ['生活零售', '餐饮美食', '美妆护肤'],
    };
    const availCats = catMapping[floor.id] || CATEGORIES.map((c) => c.name);

    const cols = 5;
    const rows = 4;
    const marginX = 40;
    const marginY = 40;
    const gapX = 20;
    const gapY = 20;
    const availW = floor.width - marginX * 2;
    const availH = floor.height - marginY * 2 - 60;
    const cellW = (availW - gapX * (cols - 1)) / cols;
    const cellH = (availH - gapY * (rows - 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rnd() < 0.08) continue;
        const catName = availCats[Math.floor(rnd() * availCats.length)];
        let catObj = CATEGORIES.find((c2) => c2.name === catName);
        let sub: string;
        if (catObj) {
          sub = catObj.sub[Math.floor(rnd() * catObj.sub.length)];
        } else {
          const parent = CATEGORIES.find((c2) => c2.sub.includes(catName));
          catObj = parent || CATEGORIES[0];
          sub = catName;
        }
        const brands = BRANDS[sub] || ['本地品牌'];
        const brand = brands[Math.floor(rnd() * brands.length)];
        const zoneIdx = floorZones.length > 0 ? Math.floor(rnd() * floorZones.length) : 0;
        const zone = floorZones[zoneIdx] || { id: `${floor.id}-Z`, name: '综合区', floorId: floor.id };

        const w = cellW * (rnd() > 0.7 ? 1.5 : 1);
        const h = cellH * (rnd() > 0.8 ? 1.3 : 1);
        const x = marginX + c * (cellW + gapX);
        const y = marginY + r * (cellH + gapY) + 30;

        const statusRnd = rnd();
        let status: Shop['status'] = 'open';
        if (statusRnd < 0.06) status = 'vacant';
        else if (statusRnd < 0.10) status = 'renovation';

        const area = Math.round((w * h) / 8);
        shops.push({
          id: `S${String(idCounter).padStart(4, '0')}`,
          name: `${brand} ${sub}`,
          brand,
          category: catObj.name,
          subCategory: sub,
          floorId: floor.id,
          zoneId: zone.id,
          area,
          x, y, w, h,
          status,
          employees: status === 'open' ? Math.max(2, Math.round(rnd() * 15 + 3)) : 0,
        });
        idCounter++;
      }
    }
  });
  return shops;
}

export function getLeases(shops: Shop[]): Lease[] {
  const rnd = seededRandom(101);
  const today = new Date(2026, 5, 15);
  return shops
    .filter((s) => s.status !== 'vacant')
    .map((s, idx) => {
      const startMonthsAgo = Math.floor(rnd() * 36 + 1);
      const durationMonths = Math.floor(rnd() * 36 + 12);
      const start = new Date(today);
      start.setMonth(start.getMonth() - startMonthsAgo);
      const end = new Date(start);
      end.setMonth(end.getMonth() + durationMonths);
      const rentBase = s.area * (80 + rnd() * 220);
      return {
        id: `L${String(idx + 1).padStart(5, '0')}`,
        shopId: s.id,
        tenantName: s.brand,
        startDate: formatDate(start),
        endDate: formatDate(end),
        monthlyRent: Math.round(rentBase),
        depositMonths: rnd() > 0.5 ? 3 : 2,
      };
    });
}

export function generateCameraTraffic(startDate: Date, days: number): CameraTrafficRecord[] {
  const rnd = seededRandom(202);
  const records: CameraTrafficRecord[] = [];
  const gates = getGates();

  for (let d = 0; d < days; d++) {
    const day = addDays(startDate, d);
    const dowFactor = day.getDay() === 0 || day.getDay() === 6 ? 1.4 : 1.0;
    const holidayFactor = (day.getMonth() === 0 && day.getDate() <= 3) || (day.getMonth() === 9 && day.getDate() >= 1 && day.getDate() <= 7) ? 2.0 : 1.0;
    const dayFactor = dowFactor * holidayFactor;

    for (let h = 9; h <= 22; h++) {
      let hourFactor = 1;
      if (h >= 9 && h < 11) hourFactor = 0.4;
      else if (h >= 11 && h < 14) hourFactor = 1.2;
      else if (h >= 14 && h < 17) hourFactor = 0.8;
      else if (h >= 17 && h < 20) hourFactor = 1.5;
      else if (h >= 20 && h <= 22) hourFactor = 0.9;

      gates.forEach((g) => {
        const gateFactor = g.id === 'G1' ? 1.5 : g.id === 'G5' ? 1.2 : 0.8;
        const base = 30 * dayFactor * hourFactor * gateFactor;
        const inCnt = Math.max(0, Math.round(base + rnd() * base * 0.6 - base * 0.3));
        const outCnt = Math.max(0, Math.round(base * 0.9 + rnd() * base * 0.5 - base * 0.25));
        records.push({
          timestamp: formatDate(addHours(day, h), 'YYYY-MM-DD HH:mm:ss'),
          gateId: g.id,
          floorId: g.floorId,
          inCount: inCnt,
          outCount: outCnt,
        });
      });
    }
  }
  return records;
}

export function generateShopTraffic(shops: Shop[], startDate: Date, days: number): ShopTrafficRecord[] {
  const rnd = seededRandom(303);
  const records: ShopTrafficRecord[] = [];

  for (let d = 0; d < days; d++) {
    const day = addDays(startDate, d);
    const dowFactor = day.getDay() === 0 || day.getDay() === 6 ? 1.35 : 1.0;
    const dayFactor = dowFactor;

    shops.forEach((s) => {
      if (s.status !== 'open') return;
      const catFactor = s.category === '餐饮美食' ? 1.5 : s.category === '时尚服饰' ? 1.3 : s.category === '生活零售' ? 1.1 : 0.9;
      const sizeFactor = s.area / 80;
      for (let h = 10; h <= 21; h++) {
        let hourFactor = 1;
        if (h >= 10 && h < 12) hourFactor = 0.5;
        else if (h >= 12 && h < 14) hourFactor = 1.3;
        else if (h >= 14 && h < 17) hourFactor = 0.9;
        else if (h >= 17 && h < 20) hourFactor = 1.4;
        else if (h >= 20 && h <= 21) hourFactor = 0.9;
        const base = 8 * dayFactor * hourFactor * catFactor * Math.sqrt(sizeFactor);
        const ff = Math.max(0, Math.round(base + rnd() * base * 0.8 - base * 0.4));
        const stay = Math.max(3, 10 + (s.category === '餐饮美食' ? 30 : s.category === '休闲娱乐' ? 45 : 8) + rnd() * 15 - 7.5);
        records.push({
          timestamp: formatDate(addHours(day, h), 'YYYY-MM-DD HH:mm:ss'),
          shopId: s.id,
          footfall: ff,
          avgStayMinutes: Math.round(stay),
        });
      }
    });
  }
  return records;
}

export function generatePOSRecords(shops: Shop[], startDate: Date, days: number): POSRecord[] {
  const rnd = seededRandom(404);
  const records: POSRecord[] = [];

  for (let d = 0; d < days; d++) {
    const day = addDays(startDate, d);
    const dowFactor = day.getDay() === 0 || day.getDay() === 6 ? 1.3 : 1.0;
    const dayFactor = dowFactor;

    shops.forEach((s) => {
      if (s.status !== 'open') return;
      const avgPerPerson: Record<string, number> = {
        '时尚服饰': 280, '餐饮美食': 85, '生活零售': 65, '休闲娱乐': 120, '教育培训': 300,
      };
      const app = avgPerPerson[s.category] || 100;
      const conversionRate = s.category === '餐饮美食' ? 0.55 : s.category === '时尚服饰' ? 0.18 : s.category === '生活零售' ? 0.35 : 0.25;

      for (let h = 10; h <= 21; h++) {
        let hourFactor = 1;
        if (h >= 10 && h < 12) hourFactor = 0.4;
        else if (h >= 12 && h < 14) hourFactor = 1.4;
        else if (h >= 14 && h < 17) hourFactor = 0.85;
        else if (h >= 17 && h < 20) hourFactor = 1.5;
        else if (h >= 20 && h <= 21) hourFactor = 0.95;

        const catFactor = 1 + rnd() * 0.3 - 0.15;
        const ffBase = 8 * dayFactor * hourFactor * catFactor;
        const ff = Math.max(1, Math.round(ffBase + rnd() * ffBase * 0.8 - ffBase * 0.4));
        const buyers = Math.max(0, Math.round(ff * conversionRate * (0.85 + rnd() * 0.3)));
        const avgTicket = app * (0.8 + rnd() * 0.5);
        const sales = Math.round(buyers * avgTicket);
        const refunds = Math.round(sales * (rnd() * 0.03));
        records.push({
          timestamp: formatDate(addHours(day, h), 'YYYY-MM-DD HH:mm:ss'),
          shopId: s.id,
          orderCount: buyers,
          salesAmount: sales,
          refundsAmount: refunds,
        });
      }
    });
  }
  return records;
}

export function generateMotionRecords(shops: Shop[], startDate: Date, days: number): MotionRecord[] {
  const rnd = seededRandom(505);
  const records: MotionRecord[] = [];
  const openShops = shops.filter((s) => s.status === 'open');
  const floorMap: Record<string, Shop[]> = {};
  openShops.forEach((s) => {
    floorMap[s.floorId] = floorMap[s.floorId] || [];
    floorMap[s.floorId].push(s);
  });

  for (let d = 0; d < days; d++) {
    const day = addDays(startDate, d);
    const dowFactor = day.getDay() === 0 || day.getDay() === 6 ? 1.3 : 1.0;

    Object.values(floorMap).forEach((fShops) => {
      const pairs: [Shop, Shop][] = [];
      for (let i = 0; i < fShops.length; i++) {
        for (let j = 0; j < fShops.length; j++) {
          if (i === j) continue;
          if (rnd() < 0.15) pairs.push([fShops[i], fShops[j]]);
        }
      }
      pairs.forEach(([a, b]) => {
        const distance = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
        const distFactor = Math.max(0.2, 1 - distance / 1000);
        const sameCatFactor = a.category === b.category ? 0.6 : 1;
        const cnt = Math.round(dowFactor * distFactor * sameCatFactor * (3 + rnd() * 12));
        if (cnt > 0) {
          records.push({
            timestamp: formatDate(day, 'YYYY-MM-DD HH:mm:ss'),
            fromShopId: a.id,
            toShopId: b.id,
            count: cnt,
          });
        }
      });
    });
  }
  return records;
}

export interface AggregatedTraffic {
  timeKey: string;
  date: Date;
  inCount: number;
  outCount: number;
  footfall: number;
  netFlow: number;
}

export function aggregateTrafficByTime(cameraRecords: CameraTrafficRecord[], granularity: Granularity): AggregatedTraffic[] {
  const map = new Map<string, AggregatedTraffic>();
  cameraRecords.forEach((r) => {
    const d = new Date(r.timestamp.replace(' ', 'T'));
    const key = getDateKey(d, granularity);
    if (!map.has(key)) {
      map.set(key, { timeKey: key, date: d, inCount: 0, outCount: 0, footfall: 0, netFlow: 0 });
    }
    const agg = map.get(key)!;
    agg.inCount += r.inCount;
    agg.outCount += r.outCount;
  });
  map.forEach((v) => {
    v.footfall = v.inCount + v.outCount;
    v.netFlow = v.inCount - v.outCount;
  });
  return [...map.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
}

export interface FloorTraffic {
  floorId: string;
  floorName: string;
  footfall: number;
  avgStayMinutes: number;
  shopCount: number;
}

export function aggregateFloorTraffic(shopRecords: ShopTrafficRecord[], shops: Shop[]): FloorTraffic[] {
  const floorMap: Record<string, { ff: number; stay: number; cnt: number }> = {};
  const shopsPerFloor: Record<string, number> = {};
  shops.forEach((s) => {
    shopsPerFloor[s.floorId] = (shopsPerFloor[s.floorId] || 0) + (s.status === 'open' ? 1 : 0);
  });
  shopRecords.forEach((r) => {
    const s = shops.find((sh) => sh.id === r.shopId);
    if (!s) return;
    if (!floorMap[s.floorId]) floorMap[s.floorId] = { ff: 0, stay: 0, cnt: 0 };
    const agg = floorMap[s.floorId];
    agg.ff += r.footfall;
    agg.stay += r.footfall * r.avgStayMinutes;
    agg.cnt += r.footfall;
  });
  return Object.entries(floorMap).map(([fid, v]) => {
    const f = FLOORS.find((fl) => fl.id === fid);
    return {
      floorId: fid,
      floorName: f?.name || fid,
      footfall: v.ff,
      avgStayMinutes: v.cnt > 0 ? v.stay / v.cnt : 0,
      shopCount: shopsPerFloor[fid] || 0,
    };
  });
}

export interface ShopMetric {
  shopId: string;
  shopName: string;
  floorId: string;
  category: string;
  subCategory: string;
  area: number;
  footfall: number;
  orderCount: number;
  salesAmount: number;
  refundsAmount: number;
  avgStayMinutes: number;
  employees: number;
}

export function aggregateShopMetrics(
  shopTraffic: ShopTrafficRecord[],
  posRecords: POSRecord[],
  shops: Shop[]
): ShopMetric[] {
  const map: Record<string, ShopMetric> = {};
  shops.forEach((s) => {
    map[s.id] = {
      shopId: s.id,
      shopName: s.name,
      floorId: s.floorId,
      category: s.category,
      subCategory: s.subCategory,
      area: s.area,
      footfall: 0,
      orderCount: 0,
      salesAmount: 0,
      refundsAmount: 0,
      avgStayMinutes: 0,
      employees: s.employees,
    };
  });
  const stayCnt: Record<string, number> = {};
  const staySum: Record<string, number> = {};
  shopTraffic.forEach((r) => {
    if (!map[r.shopId]) return;
    map[r.shopId].footfall += r.footfall;
    staySum[r.shopId] = (staySum[r.shopId] || 0) + r.footfall * r.avgStayMinutes;
    stayCnt[r.shopId] = (stayCnt[r.shopId] || 0) + r.footfall;
  });
  posRecords.forEach((r) => {
    if (!map[r.shopId]) return;
    map[r.shopId].orderCount += r.orderCount;
    map[r.shopId].salesAmount += r.salesAmount;
    map[r.shopId].refundsAmount += r.refundsAmount;
  });
  Object.keys(map).forEach((id) => {
    if (stayCnt[id]) map[id].avgStayMinutes = staySum[id] / stayCnt[id];
  });
  return Object.values(map);
}

export function getDefaultDateRange(): { start: Date; end: Date } {
  const end = new Date(2026, 5, 14);
  const start = addDays(end, -29);
  return { start: startOfDay(start), end: startOfDay(end) };
}

export function getYesterday(): Date {
  return startOfDay(addDays(new Date(2026, 5, 15), -1));
}
