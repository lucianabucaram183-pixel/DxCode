export interface RegionNode {
  value: string;
  label: string;
  children?: RegionNode[];
}

// 辅助生成默认城区列表（针对未单独细化区县的地级市）
function createDefaultDistricts(cityName: string): RegionNode[] {
  return [
    { value: `${cityName}市辖区`, label: '市辖区' },
    { value: `${cityName}核心城区`, label: '核心城区' },
    { value: `${cityName}高新开发区`, label: '高新开发区' },
    { value: `${cityName}经济技术开发区`, label: '经开区' },
  ];
}

export const CHINA_REGION_OPTIONS: RegionNode[] = [
  {
    value: '河南省',
    label: '河南省',
    children: [
      {
        value: '郑州市',
        label: '郑州市',
        children: [
          { value: '金水区', label: '金水区' },
          { value: '中原区', label: '中原区' },
          { value: '二七区', label: '二七区' },
          { value: '管城回族区', label: '管城回族区' },
          { value: '惠济区', label: '惠济区' },
          { value: '郑东新区', label: '郑东新区' },
          { value: '高新技术开发区', label: '高新区' },
          { value: '经济技术开发区', label: '经开区' },
        ],
      },
      {
        value: '洛阳市',
        label: '洛阳市',
        children: [
          { value: '洛龙区', label: '洛龙区' },
          { value: '涧西区', label: '涧西区' },
          { value: '西工区', label: '西工区' },
          { value: '老城区', label: '老城区' },
          { value: '瀍河回族区', label: '瀍河区' },
          { value: '伊滨区', label: '伊滨区' },
        ],
      },
      {
        value: '开封市',
        label: '开封市',
        children: [
          { value: '龙亭区', label: '龙亭区' },
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '顺河回族区', label: '顺河区' },
          { value: '禹王台区', label: '禹王台区' },
          { value: '祥符区', label: '祥符区' },
        ],
      },
      {
        value: '新乡市',
        label: '新乡市',
        children: [
          { value: '卫滨区', label: '卫滨区' },
          { value: '红旗区', label: '红旗区' },
          { value: '牧野区', label: '牧野区' },
          { value: '凤泉区', label: '凤泉区' },
        ],
      },
      {
        value: '南阳市',
        label: '南阳市',
        children: [
          { value: '卧龙区', label: '卧龙区' },
          { value: '宛城区', label: '宛城区' },
        ],
      },
      {
        value: '焦作市',
        label: '焦作市',
        children: [
          { value: '山阳区', label: '山阳区' },
          { value: '解放区', label: '解放区' },
          { value: '中站区', label: '中站区' },
          { value: '马村区', label: '马村区' },
        ],
      },
      {
        value: '许昌市',
        label: '许昌市',
        children: [
          { value: '魏都区', label: '魏都区' },
          { value: '建安区', label: '建安区' },
        ],
      },
      {
        value: '安阳市',
        label: '安阳市',
        children: [
          { value: '文峰区', label: '文峰区' },
          { value: '北关区', label: '北关区' },
          { value: '殷都区', label: '殷都区' },
          { value: '龙安区', label: '龙安区' },
        ],
      },
      {
        value: '平顶山市',
        label: '平顶山市',
        children: [
          { value: '新华区', label: '新华区' },
          { value: '卫东区', label: '卫东区' },
          { value: '湛河区', label: '湛河区' },
        ],
      },
      {
        value: '商丘市',
        label: '商丘市',
        children: [
          { value: '梁园区', label: '梁园区' },
          { value: '睢阳区', label: '睢阳区' },
        ],
      },
      {
        value: '信阳市',
        label: '信阳市',
        children: [
          { value: '浉河区', label: '浉河区' },
          { value: '平桥区', label: '平桥区' },
        ],
      },
      {
        value: '周口市',
        label: '周口市',
        children: [
          { value: '川汇区', label: '川汇区' },
          { value: '淮阳区', label: '淮阳区' },
        ],
      },
      {
        value: '驻马店市',
        label: '驻马店市',
        children: [
          { value: '驿城区', label: '驿城区' },
        ],
      },
      {
        value: '鹤壁市',
        label: '鹤壁市',
        children: [
          { value: '淇滨区', label: '淇滨区' },
          { value: '山城区', label: '山城区' },
          { value: '鹤山区', label: '鹤山区' },
        ],
      },
      {
        value: '濮阳市',
        label: '濮阳市',
        children: [
          { value: '华龙区', label: '华龙区' },
        ],
      },
      {
        value: '三门峡市',
        label: '三门峡市',
        children: [
          { value: '湖滨区', label: '湖滨区' },
          { value: '陕州区', label: '陕州区' },
        ],
      },
      {
        value: '漯河市',
        label: '漯河市',
        children: [
          { value: '源汇区', label: '源汇区' },
          { value: '郾城区', label: '郾城区' },
          { value: '召陵区', label: '召陵区' },
        ],
      },
      {
        value: '济源市',
        label: '济源市',
        children: [
          { value: '沁园街道', label: '沁园街道' },
          { value: '济水街道', label: '济水街道' },
          { value: '北海街道', label: '北海街道' },
        ],
      },
    ],
  },
  {
    value: '湖北省',
    label: '湖北省',
    children: [
      {
        value: '武汉市',
        label: '武汉市',
        children: [
          { value: '江岸区', label: '江岸区' },
          { value: '江汉区', label: '江汉区' },
          { value: '硚口区', label: '硚口区' },
          { value: '汉阳区', label: '汉阳区' },
          { value: '武昌区', label: '武昌区' },
          { value: '青山区', label: '青山区' },
          { value: '洪山区', label: '洪山区' },
          { value: '东西湖区', label: '东西湖区' },
          { value: '江夏区', label: '江夏区' },
          { value: '东湖高新区', label: '东湖高新区' },
        ],
      },
      { value: '黄石市', label: '黄石市', children: createDefaultDistricts('黄石') },
      { value: '十堰市', label: '十堰市', children: createDefaultDistricts('十堰') },
      { value: '宜昌市', label: '宜昌市', children: createDefaultDistricts('宜昌') },
      { value: '襄阳市', label: '襄阳市', children: createDefaultDistricts('襄阳') },
      { value: '鄂州市', label: '鄂州市', children: createDefaultDistricts('鄂州') },
      { value: '荆门市', label: '荆门市', children: createDefaultDistricts('荆门') },
      { value: '孝感市', label: '孝感市', children: createDefaultDistricts('孝感') },
      { value: '荆州市', label: '荆州市', children: createDefaultDistricts('荆州') },
      { value: '黄冈市', label: '黄冈市', children: createDefaultDistricts('黄冈') },
      { value: '咸宁市', label: '咸宁市', children: createDefaultDistricts('咸宁') },
      { value: '随州市', label: '随州市', children: createDefaultDistricts('随州') },
      { value: '恩施土家族苗族自治州', label: '恩施州', children: createDefaultDistricts('恩施') },
    ],
  },
  {
    value: '广东省',
    label: '广东省',
    children: [
      {
        value: '广州市',
        label: '广州市',
        children: [
          { value: '天河区', label: '天河区' },
          { value: '越秀区', label: '越秀区' },
          { value: '海珠区', label: '海珠区' },
          { value: '荔湾区', label: '荔湾区' },
          { value: '白云区', label: '白云区' },
          { value: '黄埔区', label: '黄埔区' },
          { value: '番禺区', label: '番禺区' },
          { value: '花都区', label: '花都区' },
          { value: '南沙区', label: '南沙区' },
        ],
      },
      {
        value: '深圳市',
        label: '深圳市',
        children: [
          { value: '南山区', label: '南山区' },
          { value: '福田区', label: '福田区' },
          { value: '罗湖区', label: '罗湖区' },
          { value: '宝安区', label: '宝安区' },
          { value: '龙岗区', label: '龙岗区' },
          { value: '龙华区', label: '龙华区' },
          { value: '盐田区', label: '盐田区' },
          { value: '光明区', label: '光明区' },
        ],
      },
      {
        value: '珠海市',
        label: '珠海市',
        children: [
          { value: '香洲区', label: '香洲区' },
          { value: '斗门区', label: '斗门区' },
          { value: '金湾区', label: '金湾区' },
        ],
      },
      {
        value: '佛山市',
        label: '佛山市',
        children: [
          { value: '禅城区', label: '禅城区' },
          { value: '南海区', label: '南海区' },
          { value: '顺德区', label: '顺德区' },
          { value: '三水区', label: '三水区' },
          { value: '高明区', label: '高明区' },
        ],
      },
      {
        value: '东莞市',
        label: '东莞市',
        children: [
          { value: '东城街道', label: '东城街道' },
          { value: '南城街道', label: '南城街道' },
          { value: '万江街道', label: '万江街道' },
          { value: '莞城街道', label: '莞城街道' },
          { value: '松山湖管委会', label: '松山湖' },
        ],
      },
      { value: '中山市', label: '中山市', children: createDefaultDistricts('中山') },
      { value: '惠州市', label: '惠州市', children: createDefaultDistricts('惠州') },
      { value: '江门市', label: '江门市', children: createDefaultDistricts('江门') },
      { value: '汕头市', label: '汕头市', children: createDefaultDistricts('汕头') },
      { value: '湛江市', label: '湛江市', children: createDefaultDistricts('湛江') },
      { value: '肇庆市', label: '肇庆市', children: createDefaultDistricts('肇庆') },
      { value: '清远市', label: '清远市', children: createDefaultDistricts('清远') },
    ],
  },
  {
    value: '北京市',
    label: '北京市',
    children: [
      {
        value: '北京市',
        label: '北京市辖区',
        children: [
          { value: '朝阳区', label: '朝阳区' },
          { value: '海淀区', label: '海淀区' },
          { value: '西城区', label: '西城区' },
          { value: '东城区', label: '东城区' },
          { value: '丰台区', label: '丰台区' },
          { value: '石景山区', label: '石景山区' },
          { value: '通州区', label: '通州区' },
          { value: '昌平区', label: '昌平区' },
          { value: '大兴区', label: '大兴区' },
          { value: '顺义区', label: '顺义区' },
        ],
      },
    ],
  },
  {
    value: '上海市',
    label: '上海市',
    children: [
      {
        value: '上海市',
        label: '上海市辖区',
        children: [
          { value: '浦东新区', label: '浦东新区' },
          { value: '黄浦区', label: '黄浦区' },
          { value: '徐汇区', label: '徐汇区' },
          { value: '静安区', label: '静安区' },
          { value: '长宁区', label: '长宁区' },
          { value: '普陀区', label: '普陀区' },
          { value: '虹口区', label: '虹口区' },
          { value: '杨浦区', label: '杨浦区' },
          { value: '闵行区', label: '闵行区' },
          { value: '宝山区', label: '宝山区' },
          { value: '嘉定区', label: '嘉定区' },
          { value: '松江区', label: '松江区' },
        ],
      },
    ],
  },
  {
    value: '天津市',
    label: '天津市',
    children: [
      {
        value: '天津市',
        label: '天津市辖区',
        children: [
          { value: '和平区', label: '和平区' },
          { value: '河东区', label: '河东区' },
          { value: '河西区', label: '河西区' },
          { value: '南开区', label: '南开区' },
          { value: '河北区', label: '河北区' },
          { value: '红桥区', label: '红桥区' },
          { value: '滨海新区', label: '滨海新区' },
        ],
      },
    ],
  },
  {
    value: '重庆市',
    label: '重庆市',
    children: [
      {
        value: '重庆市',
        label: '重庆市辖区',
        children: [
          { value: '渝中区', label: '渝中区' },
          { value: '江北区', label: '江北区' },
          { value: '南岸区', label: '南岸区' },
          { value: '沙坪坝区', label: '沙坪坝区' },
          { value: '九龙坡区', label: '九龙坡区' },
          { value: '渝北区', label: '渝北区' },
          { value: '巴南区', label: '巴南区' },
        ],
      },
    ],
  },
  {
    value: '四川省',
    label: '四川省',
    children: [
      {
        value: '成都市',
        label: '成都市',
        children: [
          { value: '锦江区', label: '锦江区' },
          { value: '青羊区', label: '青羊区' },
          { value: '金牛区', label: '金牛区' },
          { value: '武侯区', label: '武侯区' },
          { value: '成华区', label: '成华区' },
          { value: '高新区', label: '高新区' },
          { value: '双流区', label: '双流区' },
          { value: '郫都区', label: '郫都区' },
          { value: '温江区', label: '温江区' },
        ],
      },
      {
        value: '绵阳市',
        label: '绵阳市',
        children: [
          { value: '涪城区', label: '涪城区' },
          { value: '游仙区', label: '游仙区' },
          { value: '安州区', label: '安州区' },
        ],
      },
      { value: '德阳市', label: '德阳市', children: createDefaultDistricts('德阳') },
      { value: '宜宾市', label: '宜宾市', children: createDefaultDistricts('宜宾') },
      { value: '南充市', label: '南充市', children: createDefaultDistricts('南充') },
      { value: '泸州市', label: '泸州市', children: createDefaultDistricts('泸州') },
    ],
  },
  {
    value: '浙江省',
    label: '浙江省',
    children: [
      {
        value: '杭州市',
        label: '杭州市',
        children: [
          { value: '西湖区', label: '西湖区' },
          { value: '上城区', label: '上城区' },
          { value: '拱墅区', label: '拱墅区' },
          { value: '滨江区', label: '滨江区' },
          { value: '余杭区', label: '余杭区' },
          { value: '萧山区', label: '萧山区' },
          { value: '临平区', label: '临平区' },
          { value: '钱塘区', label: '钱塘区' },
        ],
      },
      {
        value: '宁波市',
        label: '宁波市',
        children: [
          { value: '海曙区', label: '海曙区' },
          { value: '江北区', label: '江北区' },
          { value: '镇海区', label: '镇海区' },
          { value: '北仑区', label: '北仑区' },
          { value: '鄞州区', label: '鄞州区' },
        ],
      },
      {
        value: '温州市',
        label: '温州市',
        children: [
          { value: '鹿城区', label: '鹿城区' },
          { value: '龙湾区', label: '龙湾区' },
          { value: '瓯海区', label: '瓯海区' },
          { value: '洞头区', label: '洞头区' },
        ],
      },
      { value: '嘉兴市', label: '嘉兴市', children: createDefaultDistricts('嘉兴') },
      { value: '湖州市', label: '湖州市', children: createDefaultDistricts('湖州') },
      { value: '绍兴市', label: '绍兴市', children: createDefaultDistricts('绍兴') },
      { value: '金华市', label: '金华市', children: createDefaultDistricts('金华') },
    ],
  },
  {
    value: '江苏省',
    label: '江苏省',
    children: [
      {
        value: '南京市',
        label: '南京市',
        children: [
          { value: '玄武区', label: '玄武区' },
          { value: '秦淮区', label: '秦淮区' },
          { value: '建邺区', label: '建邺区' },
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '浦口区', label: '浦口区' },
          { value: '栖霞区', label: '栖霞区' },
          { value: '雨花台区', label: '雨花台区' },
          { value: '江宁区', label: '江宁区' },
        ],
      },
      {
        value: '苏州市',
        label: '苏州市',
        children: [
          { value: '姑苏区', label: '姑苏区' },
          { value: '虎丘区', label: '虎丘区' },
          { value: '吴中区', label: '吴中区' },
          { value: '相城区', label: '相城区' },
          { value: '吴江区', label: '吴江区' },
          { value: '工业园区', label: '工业园区' },
        ],
      },
      {
        value: '无锡市',
        label: '无锡市',
        children: [
          { value: '梁溪区', label: '梁溪区' },
          { value: '锡山区', label: '锡山区' },
          { value: '惠山区', label: '惠山区' },
          { value: '滨湖区', label: '滨湖区' },
          { value: '新吴区', label: '新吴区' },
        ],
      },
      { value: '常州市', label: '常州市', children: createDefaultDistricts('常州') },
      { value: '南通市', label: '南通市', children: createDefaultDistricts('南通') },
      { value: '徐州市', label: '徐州市', children: createDefaultDistricts('徐州') },
    ],
  },
  {
    value: '陕西省',
    label: '陕西省',
    children: [
      {
        value: '西安市',
        label: '西安市',
        children: [
          { value: '雁塔区', label: '雁塔区' },
          { value: '碑林区', label: '碑林区' },
          { value: '莲湖区', label: '莲湖区' },
          { value: '未央区', label: '未央区' },
          { value: '新城区', label: '新城区' },
          { value: '灞桥区', label: '灞桥区' },
          { value: '长安区', label: '长安区' },
          { value: '高新区', label: '高新区' },
        ],
      },
      { value: '宝鸡市', label: '宝鸡市', children: createDefaultDistricts('宝鸡') },
      { value: '咸阳市', label: '咸阳市', children: createDefaultDistricts('咸阳') },
      { value: '渭南市', label: '渭南市', children: createDefaultDistricts('渭南') },
      { value: '榆林市', label: '榆林市', children: createDefaultDistricts('榆林') },
      { value: '延安市', label: '延安市', children: createDefaultDistricts('延安') },
    ],
  },
  {
    value: '山东省',
    label: '山东省',
    children: [
      {
        value: '济南市',
        label: '济南市',
        children: [
          { value: '历下区', label: '历下区' },
          { value: '市中区', label: '市中区' },
          { value: '槐荫区', label: '槐荫区' },
          { value: '天桥区', label: '天桥区' },
          { value: '历城区', label: '历城区' },
          { value: '高新区', label: '高新区' },
        ],
      },
      {
        value: '青岛市',
        label: '青岛市',
        children: [
          { value: '市南区', label: '市南区' },
          { value: '市北区', label: '市北区' },
          { value: '李沧区', label: '李沧区' },
          { value: '崂山区', label: '崂山区' },
          { value: '城阳区', label: '城阳区' },
          { value: '西海岸新区', label: '西海岸新区' },
        ],
      },
      { value: '烟台市', label: '烟台市', children: createDefaultDistricts('烟台') },
      { value: '潍坊市', label: '潍坊市', children: createDefaultDistricts('潍坊') },
      { value: '淄博市', label: '淄博市', children: createDefaultDistricts('淄博') },
      { value: '临沂市', label: '临沂市', children: createDefaultDistricts('临沂') },
    ],
  },
  {
    value: '湖南省',
    label: '湖南省',
    children: [
      {
        value: '长沙市',
        label: '长沙市',
        children: [
          { value: '岳麓区', label: '岳麓区' },
          { value: '芙蓉区', label: '芙蓉区' },
          { value: '天心区', label: '天心区' },
          { value: '开福区', label: '开福区' },
          { value: '雨花区', label: '雨花区' },
          { value: '望城区', label: '望城区' },
        ],
      },
      { value: '株洲市', label: '株洲市', children: createDefaultDistricts('株洲') },
      { value: '湘潭市', label: '湘潭市', children: createDefaultDistricts('湘潭') },
      { value: '衡阳市', label: '衡阳市', children: createDefaultDistricts('衡阳') },
      { value: '岳阳市', label: '岳阳市', children: createDefaultDistricts('岳阳') },
    ],
  },
  {
    value: '福建省',
    label: '福建省',
    children: [
      {
        value: '福州市',
        label: '福州市',
        children: [
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '台江区', label: '台江区' },
          { value: '仓山区', label: '仓山区' },
          { value: '晋安区', label: '晋安区' },
          { value: '马尾区', label: '马尾区' },
        ],
      },
      {
        value: '厦门市',
        label: '厦门市',
        children: [
          { value: '思明区', label: '思明区' },
          { value: '湖里区', label: '湖里区' },
          { value: '集美区', label: '集美区' },
          { value: '海沧区', label: '海沧区' },
        ],
      },
      { value: '泉州市', label: '泉州市', children: createDefaultDistricts('泉州') },
      { value: '漳州市', label: '漳州市', children: createDefaultDistricts('漳州') },
    ],
  },
  {
    value: '安徽省',
    label: '安徽省',
    children: [
      {
        value: '合肥市',
        label: '合肥市',
        children: [
          { value: '庐阳区', label: '庐阳区' },
          { value: '蜀山区', label: '蜀山区' },
          { value: '包河区', label: '包河区' },
          { value: '瑶海区', label: '瑶海区' },
          { value: '高新区', label: '高新区' },
          { value: '经开区', label: '经开区' },
        ],
      },
      { value: '芜湖市', label: '芜湖市', children: createDefaultDistricts('芜湖') },
      { value: '蚌埠市', label: '蚌埠市', children: createDefaultDistricts('蚌埠') },
    ],
  },
  {
    value: '河北省',
    label: '河北省',
    children: [
      {
        value: '石家庄市',
        label: '石家庄市',
        children: [
          { value: '长安区', label: '长安区' },
          { value: '桥西区', label: '桥西区' },
          { value: '新华区', label: '新华区' },
          { value: '裕华区', label: '裕华区' },
        ],
      },
      { value: '唐山市', label: '唐山市', children: createDefaultDistricts('唐山') },
      { value: '保定市', label: '保定市', children: createDefaultDistricts('保定') },
      { value: '雄安新区', label: '雄安新区', children: createDefaultDistricts('雄安') },
    ],
  },
  {
    value: '辽宁省',
    label: '辽宁省',
    children: [
      {
        value: '沈阳市',
        label: '沈阳市',
        children: [
          { value: '和平区', label: '和平区' },
          { value: '沈河区', label: '沈河区' },
          { value: '大东区', label: '大东区' },
          { value: '皇姑区', label: '皇姑区' },
          { value: '铁西区', label: '铁西区' },
          { value: '浑南区', label: '浑南区' },
        ],
      },
      {
        value: '大连市',
        label: '大连市',
        children: [
          { value: '中山区', label: '中山区' },
          { value: '西岗区', label: '西岗区' },
          { value: '沙河口区', label: '沙河口区' },
          { value: '甘井子区', label: '甘井子区' },
        ],
      },
    ],
  },
  {
    value: '江西省',
    label: '江西省',
    children: [
      {
        value: '南昌市',
        label: '南昌市',
        children: [
          { value: '东湖区', label: '东湖区' },
          { value: '西湖区', label: '西湖区' },
          { value: '青云谱区', label: '青云谱区' },
          { value: '红谷滩区', label: '红谷滩区' },
        ],
      },
      { value: '赣州市', label: '赣州市', children: createDefaultDistricts('赣州') },
      { value: '九江市', label: '九江市', children: createDefaultDistricts('九江') },
    ],
  },
  {
    value: '广西壮族自治区',
    label: '广西壮族自治区',
    children: [
      {
        value: '南宁市',
        label: '南宁市',
        children: [
          { value: '青秀区', label: '青秀区' },
          { value: '兴宁区', label: '兴宁区' },
          { value: '西乡塘区', label: '西乡塘区' },
          { value: '良庆区', label: '良庆区' },
        ],
      },
      { value: '桂林市', label: '桂林市', children: createDefaultDistricts('桂林') },
      { value: '柳州市', label: '柳州市', children: createDefaultDistricts('柳州') },
    ],
  },
  {
    value: '云南省',
    label: '云南省',
    children: [
      {
        value: '昆明市',
        label: '昆明市',
        children: [
          { value: '五华区', label: '五华区' },
          { value: '盘龙区', label: '盘龙区' },
          { value: '官渡区', label: '官渡区' },
          { value: '西山区', label: '西山区' },
        ],
      },
      { value: '大理白族自治州', label: '大理州', children: createDefaultDistricts('大理') },
      { value: '丽江市', label: '丽江市', children: createDefaultDistricts('丽江') },
    ],
  },
  {
    value: '贵州省',
    label: '贵州省',
    children: [
      {
        value: '贵阳市',
        label: '贵阳市',
        children: [
          { value: '南明区', label: '南明区' },
          { value: '云岩区', label: '云岩区' },
          { value: '观山湖区', label: '观山湖区' },
        ],
      },
      { value: '遵义市', label: '遵义市', children: createDefaultDistricts('遵义') },
    ],
  },
  {
    value: '黑龙江省',
    label: '黑龙江省',
    children: [
      {
        value: '哈尔滨市',
        label: '哈尔滨市',
        children: [
          { value: '道里区', label: '道里区' },
          { value: '南岗区', label: '南岗区' },
          { value: '道外区', label: '道外区' },
          { value: '松北区', label: '松北区' },
        ],
      },
      { value: '齐齐哈尔市', label: '齐齐哈尔市', children: createDefaultDistricts('齐齐哈尔') },
    ],
  },
  {
    value: '吉林省',
    label: '吉林省',
    children: [
      {
        value: '长春市',
        label: '长春市',
        children: [
          { value: '朝阳区', label: '朝阳区' },
          { value: '南关区', label: '南关区' },
          { value: '宽城区', label: '宽城区' },
        ],
      },
      { value: '吉林市', label: '吉林市', children: createDefaultDistricts('吉林') },
    ],
  },
  {
    value: '山西省',
    label: '山西省',
    children: [
      {
        value: '太原市',
        label: '太原市',
        children: [
          { value: '小店区', label: '小店区' },
          { value: '迎泽区', label: '迎泽区' },
          { value: '杏花岭区', label: '杏花岭区' },
          { value: '万柏林区', label: '万柏林区' },
        ],
      },
      { value: '大同市', label: '大同市', children: createDefaultDistricts('大同') },
    ],
  },
  {
    value: '内蒙古自治区',
    label: '内蒙古自治区',
    children: [
      { value: '呼和浩特市', label: '呼和浩特市', children: createDefaultDistricts('呼和浩特') },
      { value: '包头市', label: '包头市', children: createDefaultDistricts('包头') },
      { value: '鄂尔多斯市', label: '鄂尔多斯市', children: createDefaultDistricts('鄂尔多斯') },
    ],
  },
  {
    value: '新疆维吾尔自治区',
    label: '新疆维吾尔自治区',
    children: [
      { value: '乌鲁木齐市', label: '乌鲁木齐市', children: createDefaultDistricts('乌鲁木齐') },
      { value: '克拉玛依市', label: '克拉玛依市', children: createDefaultDistricts('克拉玛依') },
    ],
  },
  {
    value: '甘肃省',
    label: '甘肃省',
    children: [
      { value: '兰州市', label: '兰州市', children: createDefaultDistricts('兰州') },
    ],
  },
  {
    value: '海南省',
    label: '海南省',
    children: [
      { value: '海口市', label: '海口市', children: createDefaultDistricts('海口') },
      { value: '三亚市', label: '三亚市', children: createDefaultDistricts('三亚') },
    ],
  },
  {
    value: '宁夏回族自治区',
    label: '宁夏回族自治区',
    children: [
      { value: '银川市', label: '银川市', children: createDefaultDistricts('银川') },
    ],
  },
  {
    value: '青海省',
    label: '青海省',
    children: [
      { value: '西宁市', label: '西宁市', children: createDefaultDistricts('西宁') },
    ],
  },
  {
    value: '西藏自治区',
    label: '西藏自治区',
    children: [
      { value: '拉萨市', label: '拉萨市', children: createDefaultDistricts('拉萨') },
    ],
  },
];
