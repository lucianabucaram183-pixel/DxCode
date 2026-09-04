import React, { useState, useMemo } from 'react';
import { MapPin, X, Check, Search } from 'lucide-react';
import { CHINA_REGION_OPTIONS, RegionNode } from '../../../constants/chinaRegions';

interface ZhongyuanRegionPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRegions: string[];
  onChange: (regions: string[]) => void;
}

export default function ZhongyuanRegionPickerModal({
  isOpen,
  onClose,
  selectedRegions,
  onChange,
}: ZhongyuanRegionPickerModalProps) {
  const [activeProvince, setActiveProvince] = useState<string>(CHINA_REGION_OPTIONS[0]?.value || '河南省');
  const [activeCity, setActiveCity] = useState<string>('郑州市');
  const [searchQuery, setSearchQuery] = useState('');

  // 当前激活省份对象
  const currentProvData = useMemo(() => {
    return CHINA_REGION_OPTIONS.find((p) => p.value === activeProvince) || CHINA_REGION_OPTIONS[0];
  }, [activeProvince]);

  // 当前激活省份的城市列表
  const cityList = useMemo(() => {
    return currentProvData?.children || [];
  }, [currentProvData]);

  // 当前激活城市对象
  const currentCityData = useMemo(() => {
    return cityList.find((c) => c.value === activeCity) || cityList[0];
  }, [cityList, activeCity]);

  // 当前激活城市的区县列表
  const districtList = useMemo(() => {
    return currentCityData?.children || [];
  }, [currentCityData]);

  // 快捷：切换区县勾选
  const handleToggleDistrict = (districtName: string) => {
    if (selectedRegions.includes(districtName)) {
      onChange(selectedRegions.filter((r) => r !== districtName));
    } else {
      onChange([...selectedRegions, districtName]);
    }
  };

  // 快捷：全选/取消全选当前城市下的全部区县
  const isAllDistrictsInCitySelected = useMemo(() => {
    if (districtList.length === 0) return false;
    return districtList.every((d) => selectedRegions.includes(d.value));
  }, [districtList, selectedRegions]);

  const handleToggleAllDistrictsInCity = () => {
    const districtValues = districtList.map((d) => d.value);
    if (isAllDistrictsInCitySelected) {
      onChange(selectedRegions.filter((r) => !districtValues.includes(r)));
    } else {
      const toAdd = districtValues.filter((v) => !selectedRegions.includes(v));
      onChange([...selectedRegions, ...toAdd]);
    }
  };

  // 快捷：全选/取消全选当前省份下的全部区县
  const allDistrictsInProvince = useMemo(() => {
    const result: string[] = [];
    cityList.forEach((c) => {
      c.children?.forEach((d) => result.push(d.value));
    });
    return result;
  }, [cityList]);

  const isAllDistrictsInProvSelected = useMemo(() => {
    if (allDistrictsInProvince.length === 0) return false;
    return allDistrictsInProvince.every((d) => selectedRegions.includes(d));
  }, [allDistrictsInProvince, selectedRegions]);

  const handleToggleAllDistrictsInProvince = () => {
    if (isAllDistrictsInProvSelected) {
      onChange(selectedRegions.filter((r) => !allDistrictsInProvince.includes(r)));
    } else {
      const toAdd = allDistrictsInProvince.filter((v) => !selectedRegions.includes(v));
      onChange([...selectedRegions, ...toAdd]);
    }
  };

  // 搜索过滤匹配的全部区域（省、市、区）
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    const matches: { value: string; label: string; fullPath: string }[] = [];

    CHINA_REGION_OPTIONS.forEach((prov) => {
      prov.children?.forEach((city) => {
        city.children?.forEach((dist) => {
          if (
            dist.label.toLowerCase().includes(q) ||
            city.label.toLowerCase().includes(q) ||
            prov.label.toLowerCase().includes(q)
          ) {
            matches.push({
              value: dist.value,
              label: dist.label,
              fullPath: `${prov.label} / ${city.label} / ${dist.label}`,
            });
          }
        });
      });
    });
    return matches;
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-5 space-y-4 text-xs max-h-[88vh] flex flex-col">
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <MapPin size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                选择所属区域
              </h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                省 / 市 / 区三级层级筛选，支持全选城市及按关键词搜索
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 顶部搜索框 */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索省份、城市或区县（例如：郑州、金水区、天河区...）"
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* 主体区域 */}
        {searchQuery.trim() ? (
          /* 搜索结果视图 */
          <div className="flex-1 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-y-auto p-3 min-h-[360px] max-h-[420px] bg-slate-50/50 dark:bg-zinc-800/30">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-zinc-700">
              <span className="font-bold text-slate-700 dark:text-zinc-300">
                搜索结果（共匹配到 {searchResults.length} 个区域）
              </span>
            </div>
            {searchResults.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-zinc-500">
                未找到包含 &quot;{searchQuery}&quot; 的区域
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {searchResults.map((item) => {
                  const checked = selectedRegions.includes(item.value);
                  return (
                    <label
                      key={item.fullPath}
                      onClick={() => handleToggleDistrict(item.value)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                        checked
                          ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-500 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                          : 'bg-white dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate pr-2">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                            checked
                              ? 'bg-primary-500 border-primary-500 text-white'
                              : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                          }`}
                        >
                          {checked && <Check size={12} strokeWidth={3} />}
                        </div>
                        <span className="truncate">{item.label}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500 shrink-0">
                        {item.fullPath}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* 三列联动省/市/区层级结构 */
          <div className="flex-1 flex border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden min-h-[380px] max-h-[440px]">
            {/* 1. 省份列 */}
            <div className="w-1/4 border-r border-slate-200 dark:border-zinc-800 overflow-y-auto bg-slate-50 dark:bg-zinc-800/40 divide-y divide-slate-100 dark:divide-zinc-800">
              <div className="px-3 py-2 bg-slate-100/70 dark:bg-zinc-800 font-bold text-slate-500 dark:text-zinc-400 text-[11px] sticky top-0 z-10">
                省份 / 直辖市
              </div>
              {CHINA_REGION_OPTIONS.map((prov) => {
                const isActive = activeProvince === prov.value;
                // 计算当前省份下已勾选的区县数
                let selectedInProvCount = 0;
                prov.children?.forEach((city) => {
                  city.children?.forEach((dist) => {
                    if (selectedRegions.includes(dist.value)) selectedInProvCount++;
                  });
                });

                return (
                  <button
                    key={prov.value}
                    type="button"
                    onClick={() => {
                      setActiveProvince(prov.value);
                      if (prov.children && prov.children[0]) {
                        setActiveCity(prov.children[0].value);
                      }
                    }}
                    className={`w-full px-3 py-2.5 text-left flex items-center justify-between font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 font-bold shadow-2xs'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="truncate">{prov.label}</span>
                    {selectedInProvCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 rounded-full text-[10px] font-bold">
                        {selectedInProvCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 2. 地级市列 */}
            <div className="w-1/4 border-r border-slate-200 dark:border-zinc-800 overflow-y-auto bg-slate-50/50 dark:bg-zinc-800/20 divide-y divide-slate-100 dark:divide-zinc-800">
              <div className="px-3 py-2 bg-slate-100/70 dark:bg-zinc-800 font-bold text-slate-500 dark:text-zinc-400 text-[11px] sticky top-0 z-10 flex items-center justify-between">
                <span>城市</span>
                <button
                  type="button"
                  onClick={handleToggleAllDistrictsInProvince}
                  className="text-[10px] text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                >
                  {isAllDistrictsInProvSelected ? '取消全省' : '全选全省'}
                </button>
              </div>
              {cityList.map((city) => {
                const isActive = activeCity === city.value;
                const cityDistricts = city.children || [];
                const selectedInCityCount = cityDistricts.filter((d) => selectedRegions.includes(d.value)).length;

                return (
                  <button
                    key={city.value}
                    type="button"
                    onClick={() => setActiveCity(city.value)}
                    className={`w-full px-3 py-2.5 text-left flex items-center justify-between font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 font-bold shadow-2xs'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100/70 dark:hover:bg-zinc-800/70'
                    }`}
                  >
                    <span className="truncate">{city.label}</span>
                    {selectedInCityCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 rounded-full text-[10px] font-bold">
                        {selectedInCityCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3. 区县多选列 */}
            <div className="w-2/4 p-4 overflow-y-auto flex flex-col space-y-3 bg-white dark:bg-zinc-900">
              {/* 区县头部栏 */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <span className="font-bold text-slate-800 dark:text-zinc-200">
                  {currentCityData?.label || '区县'} (共 {districtList.length} 个区县)
                </span>
                <button
                  type="button"
                  onClick={handleToggleAllDistrictsInCity}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isAllDistrictsInCitySelected
                      ? 'bg-primary-50 text-primary-700 border-primary-300 dark:bg-primary-950 dark:text-primary-300 dark:border-primary-800'
                      : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 hover:bg-slate-200'
                  }`}
                >
                  {isAllDistrictsInCitySelected ? '✓ 已全选该市全部区县' : '+ 选择该市全部区县'}
                </button>
              </div>

              {/* 区县网格 */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {districtList.map((district) => {
                  const checked = selectedRegions.includes(district.value);
                  return (
                    <label
                      key={district.value}
                      onClick={() => handleToggleDistrict(district.value)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                        checked
                          ? 'bg-primary-50/80 dark:bg-primary-950/40 border-primary-500 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                          : 'bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          checked
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        {checked && <Check size={12} strokeWidth={3} />}
                      </div>
                      <span className="truncate">{district.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 弹窗底部操作 */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
          <div className="text-slate-500 text-xs">
            已累计选择{' '}
            <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">
              {selectedRegions.length}
            </strong>{' '}
            个区域
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange([])}
              className="px-3.5 py-1.5 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl cursor-pointer text-xs transition-colors"
            >
              清空已选
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer text-xs transition-colors"
            >
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
