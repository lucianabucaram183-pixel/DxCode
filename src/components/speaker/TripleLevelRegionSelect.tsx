import React, { useMemo, useState, useEffect } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  MapPin,
  RotateCcw,
  X,
} from 'lucide-react';
import { CHINA_REGION_OPTIONS, RegionNode } from '../../data/chinaRegions';
import { EffectiveRegionConfig } from '../../types/speakerBroadcast';

export interface TripleLevelRegionSelectProps {
  value: EffectiveRegionConfig;
  onChange: (val: EffectiveRegionConfig) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** 对齐参数（保持向后兼容） */
  align?: 'left' | 'right';
}

// ─── 预构建省市区快速索引字典 ───
const PROVINCE_MAP = new Map<string, RegionNode>();
const CITY_MAP = new Map<string, RegionNode>();
const CITY_TO_PROVINCE = new Map<string, string>();
const DISTRICT_TO_CITY = new Map<string, string>();

let TOTAL_CITIES_COUNT = 0;
let TOTAL_DISTRICTS_COUNT = 0;

CHINA_REGION_OPTIONS.forEach((prov) => {
  PROVINCE_MAP.set(prov.value, prov);
  (prov.children || []).forEach((city) => {
    TOTAL_CITIES_COUNT++;
    CITY_MAP.set(city.value, city);
    CITY_TO_PROVINCE.set(city.value, prov.value);
    (city.children || []).forEach((dist) => {
      TOTAL_DISTRICTS_COUNT++;
      DISTRICT_TO_CITY.set(dist.value, city.value);
    });
  });
});

export interface SelectedCityState {
  allDistricts: boolean;
  districts: string[];
}

export interface SelectedProvinceState {
  allCities: boolean;
  cities: Record<string, SelectedCityState>;
}

export type RegionSelectionMap = Record<string, SelectedProvinceState>;

/**
 * 格式化地区摘要展示文本（向后兼容导出）
 */
export function formatRegionSummary(cfg: {
  allProvinces: boolean;
  provinces: string[];
  allCities: boolean;
  cities: string[];
  allDistricts: boolean;
  districts: string[];
}): string {
  if (cfg.allProvinces || !cfg.provinces || cfg.provinces.length === 0) {
    return '全部省份（全国通用）';
  }

  let provPart = '';
  if (cfg.provinces.length > 2) {
    provPart = `${cfg.provinces.slice(0, 2).join('、')}等${cfg.provinces.length}个省`;
  } else {
    provPart = cfg.provinces.join('、');
  }

  if (cfg.allCities || !cfg.cities || cfg.cities.length === 0) {
    return `${provPart}(全部城市)`;
  }

  let cityPart = '';
  if (cfg.cities.length > 2) {
    cityPart = `${cfg.cities.slice(0, 2).join('、')}等${cfg.cities.length}市`;
  } else {
    cityPart = cfg.cities.join('、');
  }

  if (cfg.allDistricts || !cfg.districts || cfg.districts.length === 0) {
    return `${provPart}-${cityPart}(全部区县)`;
  }

  const distText =
    cfg.districts.length > 2
      ? `${cfg.districts.slice(0, 2).join('、')}等${cfg.districts.length}区`
      : cfg.districts.join('、');

  return `${provPart}-${cityPart}(${distText})`;
}

/**
 * 依据结构化选择字典生成摘要及输出对象
 */
function buildSummaryAndConfig(
  isNationwide: boolean,
  selection: RegionSelectionMap
): {
  summary: string;
  allProvinces: boolean;
  provinces: string[];
  allCities: boolean;
  cities: string[];
  allDistricts: boolean;
  districts: string[];
  totalProvinces: number;
  totalCities: number;
  totalDistricts: number;
} {
  if (isNationwide) {
    return {
      summary: '全部省份（全国通用）',
      allProvinces: true,
      provinces: [],
      allCities: true,
      cities: [],
      allDistricts: true,
      districts: [],
      totalProvinces: CHINA_REGION_OPTIONS.length,
      totalCities: TOTAL_CITIES_COUNT,
      totalDistricts: TOTAL_DISTRICTS_COUNT,
    };
  }

  const selectedProvKeys = Object.keys(selection).filter((p) => {
    const pState = selection[p];
    return pState && (pState.allCities || Object.keys(pState.cities).length > 0);
  });

  if (selectedProvKeys.length === 0) {
    return {
      summary: '未选择任何区域（请勾选范围或设为全国通用）',
      allProvinces: false,
      provinces: [],
      allCities: false,
      cities: [],
      allDistricts: false,
      districts: [],
      totalProvinces: 0,
      totalCities: 0,
      totalDistricts: 0,
    };
  }

  const provSummaries: string[] = [];
  const provincesList: string[] = [];
  const citiesList: string[] = [];
  const districtsList: string[] = [];
  let totalCityCount = 0;
  let totalDistCount = 0;

  selectedProvKeys.forEach((provName) => {
    provincesList.push(provName);
    const pState = selection[provName];
    const provNode = PROVINCE_MAP.get(provName);
    const allProvCities = provNode?.children || [];

    if (pState.allCities) {
      provSummaries.push(`${provName}(全部城市)`);
      totalCityCount += allProvCities.length;
      allProvCities.forEach((c) => {
        citiesList.push(c.value);
        totalDistCount += c.children?.length || 0;
      });
    } else {
      const citySummaries: string[] = [];
      const cityKeys = Object.keys(pState.cities);
      cityKeys.forEach((cityName) => {
        citiesList.push(cityName);
        totalCityCount++;
        const cState = pState.cities[cityName];
        const cityNode = CITY_MAP.get(cityName);
        const allDistricts = cityNode?.children || [];

        if (cState.allDistricts) {
          citySummaries.push(`${cityName}(全部区县)`);
          totalDistCount += allDistricts.length;
        } else {
          totalDistCount += cState.districts.length;
          districtsList.push(...cState.districts);
          if (cState.districts.length > 2) {
            citySummaries.push(
              `${cityName}(${cState.districts.slice(0, 2).join('、')}等${cState.districts.length}区)`
            );
          } else {
            citySummaries.push(`${cityName}(${cState.districts.join('、')})`);
          }
        }
      });

      if (citySummaries.length > 0) {
        provSummaries.push(`${provName}-${citySummaries.join('、')}`);
      }
    }
  });

  const summary = provSummaries.join('；');
  const allCitiesSelected =
    selectedProvKeys.length > 0 &&
    selectedProvKeys.every((p) => selection[p]?.allCities);
  const allDistrictsSelected =
    citiesList.length > 0 &&
    selectedProvKeys.every((p) => {
      const pState = selection[p];
      if (pState.allCities) return true;
      return Object.values(pState.cities).every((c) => c.allDistricts);
    });

  return {
    summary,
    allProvinces: false,
    provinces: provincesList,
    allCities: allCitiesSelected,
    cities: citiesList,
    allDistricts: allDistrictsSelected,
    districts: districtsList,
    totalProvinces: provincesList.length,
    totalCities: totalCityCount,
    totalDistricts: totalDistCount,
  };
}

/**
 * 将外部 EffectiveRegionConfig 解析为内部交互状态
 */
function parseInitialState(val: EffectiveRegionConfig): {
  isNationwide: boolean;
  selection: RegionSelectionMap;
} {
  if (val.allProvinces || !val.provinces || val.provinces.length === 0) {
    return {
      isNationwide: true,
      selection: {},
    };
  }

  const selection: RegionSelectionMap = {};
  val.provinces.forEach((pName) => {
    const provNode = PROVINCE_MAP.get(pName);
    if (!provNode) return;
    const allProvCities = provNode.children || [];

    if (val.allCities) {
      selection[pName] = { allCities: true, cities: {} };
    } else {
      const pCities = allProvCities.filter((c) => (val.cities || []).includes(c.value));
      if (pCities.length === 0) {
        selection[pName] = { allCities: true, cities: {} };
      } else {
        const citiesMap: Record<string, SelectedCityState> = {};
        pCities.forEach((c) => {
          const allDistricts = c.children || [];
          if (val.allDistricts) {
            citiesMap[c.value] = { allDistricts: true, districts: [] };
          } else {
            const matchedDists = allDistricts
              .filter((d) => (val.districts || []).includes(d.value))
              .map((d) => d.value);
            if (matchedDists.length === 0 || matchedDists.length === allDistricts.length) {
              citiesMap[c.value] = { allDistricts: true, districts: [] };
            } else {
              citiesMap[c.value] = { allDistricts: false, districts: matchedDists };
            }
          }
        });
        selection[pName] = {
          allCities: pCities.length === allProvCities.length && val.allDistricts,
          cities: citiesMap,
        };
      }
    }
  });

  return {
    isNationwide: false,
    selection,
  };
}

export default function TripleLevelRegionSelect({
  value,
  onChange,
  placeholder = '请选择生效区域（省市县三级多选）',
  disabled = false,
  className = '',
}: TripleLevelRegionSelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  // 内部编辑模式：全国通用 vs 自定义
  const [isNationwide, setIsNationwide] = useState(true);
  const [selection, setSelection] = useState<RegionSelectionMap>({});

  // 当前聚焦省份与城市
  const [activeProvince, setActiveProvince] = useState<string>(CHINA_REGION_OPTIONS[0]?.value || '河南省');
  const [activeCity, setActiveCity] = useState<string>('郑州市');

  // 当弹窗打开时，同步外部数据
  useEffect(() => {
    if (isOpen) {
      const parsed = parseInitialState(value);
      setIsNationwide(parsed.isNationwide);
      setSelection(parsed.selection);

      // 设置默认选中的省份与城市
      const initialProv =
        (!parsed.isNationwide && Object.keys(parsed.selection)[0]) ||
        CHINA_REGION_OPTIONS[0]?.value ||
        '河南省';
      setActiveProvince(initialProv);

      const provNode = PROVINCE_MAP.get(initialProv);
      const firstCity =
        (!parsed.isNationwide &&
          parsed.selection[initialProv] &&
          Object.keys(parsed.selection[initialProv].cities)[0]) ||
        provNode?.children?.[0]?.value ||
        '郑州市';
      setActiveCity(firstCity);
    }
  }, [isOpen, value]);

  // 实时计算预览与统计
  const summaryInfo = useMemo(() => {
    return buildSummaryAndConfig(isNationwide, selection);
  }, [isNationwide, selection]);

  // 当前聚焦省份节点与城市列表
  const activeProvNode = useMemo(() => {
    return PROVINCE_MAP.get(activeProvince) || CHINA_REGION_OPTIONS[0];
  }, [activeProvince]);

  const activeProvCities = useMemo(() => {
    return activeProvNode?.children || [];
  }, [activeProvNode]);

  // 当前聚焦城市节点与区县列表
  const activeCityNode = useMemo(() => {
    return CITY_MAP.get(activeCity) || activeProvCities[0] || null;
  }, [activeCity, activeProvCities]);

  const activeCityDistricts = useMemo(() => {
    return activeCityNode?.children || [];
  }, [activeCityNode]);

  // 切换聚焦省份
  const handleSelectProvinceTab = (provName: string) => {
    setActiveProvince(provName);
    const pNode = PROVINCE_MAP.get(provName);
    if (pNode && pNode.children && pNode.children.length > 0) {
      // 优先聚焦该省下已选中的第一个城市，若无则取首个城市
      const provState = selection[provName];
      const selectedCityKeys = provState ? Object.keys(provState.cities) : [];
      const targetCity = selectedCityKeys.length > 0 ? selectedCityKeys[0] : pNode.children[0].value;
      setActiveCity(targetCity);
    }
  };

  // ─── 省级批量操作：全选该省全部城市 ───
  const isProvAllCitiesSelected = Boolean(selection[activeProvince]?.allCities);

  const handleToggleAllCitiesInActiveProvince = () => {
    setIsNationwide(false);
    setSelection((prev) => {
      const next = { ...prev };
      if (isProvAllCitiesSelected) {
        // 取消全选该省全部城市 -> 清空该省选择
        delete next[activeProvince];
      } else {
        // 全选该省全部城市
        const citiesMap: Record<string, SelectedCityState> = {};
        activeProvCities.forEach((c) => {
          citiesMap[c.value] = { allDistricts: true, districts: [] };
        });
        next[activeProvince] = {
          allCities: true,
          cities: citiesMap,
        };
      }
      return next;
    });
  };

  // ─── 市级操作：勾选/取消单个城市 ───
  const handleToggleCity = (cityName: string) => {
    setIsNationwide(false);
    setSelection((prev) => {
      const next = { ...prev };
      const provState = next[activeProvince];

      let currentCities: Record<string, SelectedCityState> = {};
      if (provState) {
        if (provState.allCities) {
          activeProvCities.forEach((c) => {
            currentCities[c.value] = { allDistricts: true, districts: [] };
          });
        } else {
          currentCities = { ...provState.cities };
        }
      }

      if (currentCities[cityName]) {
        delete currentCities[cityName];
      } else {
        currentCities[cityName] = { allDistricts: true, districts: [] };
      }

      const remainingKeys = Object.keys(currentCities);
      if (remainingKeys.length === 0) {
        delete next[activeProvince];
      } else {
        const isAll =
          remainingKeys.length === activeProvCities.length &&
          remainingKeys.every((k) => currentCities[k].allDistricts);
        next[activeProvince] = {
          allCities: isAll,
          cities: currentCities,
        };
      }
      return next;
    });
  };

  // ─── 区县批量操作：全选该市全部区县 ───
  const currentCityState = selection[activeProvince]?.cities?.[activeCity];
  const isCityAllDistrictsSelected =
    Boolean(selection[activeProvince]?.allCities) ||
    Boolean(currentCityState?.allDistricts);

  const handleToggleAllDistrictsInActiveCity = () => {
    if (!activeCity) return;
    setIsNationwide(false);
    setSelection((prev) => {
      const next = { ...prev };

      let currentCities: Record<string, SelectedCityState> = {};
      if (next[activeProvince]) {
        if (next[activeProvince].allCities) {
          activeProvCities.forEach((c) => {
            currentCities[c.value] = { allDistricts: true, districts: [] };
          });
        } else {
          currentCities = { ...next[activeProvince].cities };
        }
      }

      if (isCityAllDistrictsSelected) {
        // 取消全选该市全部区县 -> 移除此市
        delete currentCities[activeCity];
      } else {
        // 全选该市全部区县
        currentCities[activeCity] = { allDistricts: true, districts: [] };
      }

      const remainingKeys = Object.keys(currentCities);
      if (remainingKeys.length === 0) {
        delete next[activeProvince];
      } else {
        const isAll =
          remainingKeys.length === activeProvCities.length &&
          remainingKeys.every((k) => currentCities[k].allDistricts);
        next[activeProvince] = {
          allCities: isAll,
          cities: currentCities,
        };
      }
      return next;
    });
  };

  // ─── 区县单选操作：勾选/取消单个区县 ───
  const handleToggleDistrict = (distName: string) => {
    if (!activeCity) return;
    setIsNationwide(false);
    setSelection((prev) => {
      const next = { ...prev };
      const allDists = activeCityDistricts.map((d) => d.value);

      let currentCities: Record<string, SelectedCityState> = {};
      if (next[activeProvince]) {
        if (next[activeProvince].allCities) {
          activeProvCities.forEach((c) => {
            currentCities[c.value] = { allDistricts: true, districts: [] };
          });
        } else {
          currentCities = { ...next[activeProvince].cities };
        }
      }

      let currentDists: string[] = [];
      const cState = currentCities[activeCity];
      if (cState) {
        if (cState.allDistricts) {
          currentDists = [...allDists];
        } else {
          currentDists = [...cState.districts];
        }
      }

      if (currentDists.includes(distName)) {
        currentDists = currentDists.filter((d) => d !== distName);
      } else {
        currentDists.push(distName);
      }

      if (currentDists.length === 0) {
        delete currentCities[activeCity];
      } else if (currentDists.length === allDists.length) {
        currentCities[activeCity] = { allDistricts: true, districts: [] };
      } else {
        currentCities[activeCity] = { allDistricts: false, districts: currentDists };
      }

      const remainingKeys = Object.keys(currentCities);
      if (remainingKeys.length === 0) {
        delete next[activeProvince];
      } else {
        const isAll =
          remainingKeys.length === activeProvCities.length &&
          remainingKeys.every((k) => currentCities[k].allDistricts);
        next[activeProvince] = {
          allCities: isAll,
          cities: currentCities,
        };
      }
      return next;
    });
  };

  // ─── 确认保存 ───
  const handleConfirm = () => {
    const configResult: EffectiveRegionConfig = {
      allProvinces: summaryInfo.allProvinces,
      provinces: summaryInfo.provinces,
      allCities: summaryInfo.allCities,
      cities: summaryInfo.cities,
      allDistricts: summaryInfo.allDistricts,
      districts: summaryInfo.districts,
      summary: summaryInfo.summary,
    };
    onChange(configResult);
    setIsOpen(false);
  };

  // ─── 设为全国通用 ───
  const handleSetNationwide = () => {
    setIsNationwide(true);
    setSelection({});
  };

  // ─── 清空自定义已选 ───
  const handleClearSelection = () => {
    setIsNationwide(false);
    setSelection({});
  };

  const displaySummary = value.summary || placeholder;

  return (
    <div className={`relative text-xs ${className}`}>
      {/* 触发输入展示条 */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(true)}
        title={displaySummary}
        className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all outline-none ${
          disabled
            ? 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed border-slate-200 dark:border-zinc-700'
            : isOpen
            ? 'border-primary-500 ring-2 ring-primary-500/20 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 cursor-pointer shadow-xs'
            : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 hover:border-primary-400 text-slate-800 dark:text-zinc-100 cursor-pointer shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MapPin size={14} className="text-primary-600 dark:text-primary-400 shrink-0" />
          <span className="truncate font-medium text-xs">
            {displaySummary}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-primary-500' : ''
          }`}
        />
      </button>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 居中浮动 Modal 选择弹窗 (z-[70]，避免嵌套与纵向溢出) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-4xl w-full max-h-[88vh] h-[600px] p-5 flex flex-col space-y-3.5 text-xs select-none animate-in zoom-in-95 duration-150">
            {/* 顶栏：标题与关闭按钮 */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Globe size={18} className="text-primary-500 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  选择生效区域 (省-市-区/县三级联动)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* ────────────────────────────────────────────────────────────────────────── */}
            {/* 内容区域：三级联动视图（直接常驻展示，最大化垂直可视区域） */}
            {/* ────────────────────────────────────────────────────────────────────────── */}
            <div className="flex-1 flex border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden min-h-[400px] bg-white dark:bg-zinc-900">
                {/* ─── 第 1 列：省 / 直辖市导航 (28%) ─── */}
                <div className="w-[28%] border-r border-slate-200 dark:border-zinc-800 flex flex-col bg-slate-50 dark:bg-zinc-800/40">
                  <div className="px-3.5 py-2.5 font-bold text-slate-700 dark:text-zinc-200 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs bg-slate-100/70 dark:bg-zinc-800/80">
                    <span>1. 省 / 直辖市</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      共 {CHINA_REGION_OPTIONS.length} 个
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/70 custom-scrollbar">
                    {CHINA_REGION_OPTIONS.map((prov) => {
                      const isActive = activeProvince === prov.value;
                      const provState = selection[prov.value];
                      const selectedCityCount = provState ? Object.keys(provState.cities).length : 0;
                      const isAll = Boolean(provState?.allCities);

                      return (
                        <button
                          key={prov.value}
                          type="button"
                          onClick={() => handleSelectProvinceTab(prov.value)}
                          className={`w-full px-3 py-2.5 text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                            isActive
                              ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 font-bold shadow-2xs border-l-3 border-primary-500'
                              : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100/80 dark:hover:bg-zinc-800/80'
                          }`}
                        >
                          <span className="truncate">{prov.label}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAll ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                全部城市
                              </span>
                            ) : selectedCityCount > 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300">
                                已选 {selectedCityCount} 市
                              </span>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ─── 第 2 列：地级市选择与聚焦 (36%) ─── */}
                <div className="w-[36%] border-r border-slate-200 dark:border-zinc-800 flex flex-col bg-white dark:bg-zinc-900">
                  {/* 省份快捷工具栏：显示该省城市数及全选按钮 */}
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs bg-slate-50/60 dark:bg-zinc-800/40">
                    <span className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                      2. 城市 · {activeProvince} ({activeProvCities.length}市)
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAllCitiesInActiveProvince}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                        isProvAllCitiesSelected
                          ? 'bg-primary-50 text-primary-700 border-primary-300 dark:bg-primary-950 dark:text-primary-300 dark:border-primary-800'
                          : 'bg-white text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 hover:bg-slate-100'
                      }`}
                    >
                      {isProvAllCitiesSelected ? '✓ 已全选全部市' : '+ 全选该省全部市'}
                    </button>
                  </div>

                  {/* 城市多选列表 */}
                  <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar">
                    {activeProvCities.map((city) => {
                      const isCurrentActive = activeCity === city.value;
                      const cState = selection[activeProvince]?.cities?.[city.value];
                      const isChecked =
                        Boolean(selection[activeProvince]?.allCities) ||
                        Boolean(cState);
                      const isAllDistricts =
                        Boolean(selection[activeProvince]?.allCities) ||
                        Boolean(cState?.allDistricts);
                      const selectedDistCount = cState ? cState.districts.length : 0;

                      return (
                        <div
                          key={city.value}
                          onClick={() => setActiveCity(city.value)}
                          className={`flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                            isCurrentActive
                              ? 'bg-primary-50/60 dark:bg-primary-950/30 border-primary-400 dark:border-primary-700 shadow-2xs font-bold text-slate-900 dark:text-white'
                              : 'bg-slate-50/50 dark:bg-zinc-800/40 border-slate-200/80 dark:border-zinc-700/70 text-slate-700 dark:text-zinc-300 hover:bg-slate-100/80'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {/* 复选框 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleCity(city.value);
                              }}
                              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                                isChecked
                                  ? 'bg-primary-500 border-primary-500 text-white'
                                  : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                              }`}
                            >
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </button>
                            <span className="truncate">{city.label}</span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAllDistricts ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                全部区县
                              </span>
                            ) : selectedDistCount > 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300">
                                已选 {selectedDistCount} 区
                              </span>
                            ) : null}
                            <ChevronRight
                              size={14}
                              className={`transition-colors ${
                                isCurrentActive ? 'text-primary-500' : 'text-slate-300 dark:text-zinc-600'
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ─── 第 3 列：区 / 县多选卡片网格 (36%) ─── */}
                <div className="w-[36%] flex flex-col bg-slate-50/40 dark:bg-zinc-800/20">
                  {/* 城市快捷工具栏：显示该市区县数及全选按钮 */}
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs bg-slate-50/60 dark:bg-zinc-800/40">
                    <span className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                      3. 区/县 · {activeCity} ({activeCityDistricts.length}区/县)
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAllDistrictsInActiveCity}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                        isCityAllDistrictsSelected
                          ? 'bg-primary-50 text-primary-700 border-primary-300 dark:bg-primary-950 dark:text-primary-300 dark:border-primary-800'
                          : 'bg-white text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 hover:bg-slate-100'
                      }`}
                    >
                      {isCityAllDistrictsSelected ? '✓ 已全选全部区县' : '+ 全选该市全部区县'}
                    </button>
                  </div>

                  {/* 区县卡片多选网格 */}
                  <div className="flex-1 overflow-y-auto p-2.5 custom-scrollbar">
                    <div className="grid grid-cols-2 gap-2">
                      {activeCityDistricts.map((dist) => {
                        const isChecked =
                          Boolean(selection[activeProvince]?.allCities) ||
                          Boolean(currentCityState?.allDistricts) ||
                          Boolean(currentCityState?.districts.includes(dist.value));

                        return (
                          <label
                            key={dist.value}
                            onClick={() => handleToggleDistrict(dist.value)}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                              isChecked
                                ? 'bg-primary-50/80 dark:bg-primary-950/40 border-primary-500 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                                : 'bg-white dark:bg-zinc-800/60 border-slate-200/90 dark:border-zinc-700/80 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                isChecked
                                  ? 'bg-primary-500 border-primary-500 text-white'
                                  : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                              }`}
                            >
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="truncate">{dist.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

            {/* ────────────────────────────────────────────────────────────────────────── */}
            {/* 底部按钮栏（已移除预览内容，全国通用移至底部） */}
            {/* ────────────────────────────────────────────────────────────────────────── */}
            <div className="flex items-center justify-end gap-2.5 pt-2.5 border-t border-slate-100 dark:border-zinc-800 text-xs">
              <button
                type="button"
                onClick={handleSetNationwide}
                className={`px-3.5 py-1.5 rounded-xl border font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isNationwide
                    ? 'bg-primary-50 text-primary-700 border-primary-500 dark:bg-primary-950/80 dark:text-primary-300 dark:border-primary-700 shadow-2xs font-bold'
                    : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Globe size={13} className={isNationwide ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400'} />
                <span>全国通用（默认兜底）</span>
              </button>

              <button
                type="button"
                onClick={handleClearSelection}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors flex items-center gap-1"
              >
                <RotateCcw size={12} />
                <span>清空已选</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                取消
              </button>

              <button
                type="button"
                onClick={handleConfirm}
                className="px-5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold shadow-xs cursor-pointer transition-all"
              >
                确定保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
