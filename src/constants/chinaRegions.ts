// 全国核心省市区级联数据源

export interface RegionNode {
  value: string;
  label: string;
  children?: RegionNode[];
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
          { value: '高新技术开发区', label: '高新技术开发区' },
          { value: '经开区', label: '经开区' },
        ],
      },
      {
        value: '洛阳市',
        label: '洛阳市',
        children: [
          { value: '西工区', label: '西工区' },
          { value: '涧西区', label: '涧西区' },
          { value: '洛龙区', label: '洛龙区' },
          { value: '老城区', label: '老城区' },
          { value: '瀍河回族区', label: '瀍河回族区' },
        ],
      },
      {
        value: '开封市',
        label: '开封市',
        children: [
          { value: '龙亭区', label: '龙亭区' },
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '禹王台区', label: '禹王台区' },
          { value: '顺河回族区', label: '顺河回族区' },
        ],
      },
      {
        value: '新乡市',
        label: '新乡市',
        children: [
          { value: '红旗区', label: '红旗区' },
          { value: '卫滨区', label: '卫滨区' },
          { value: '牧野区', label: '牧野区' },
        ],
      },
      {
        value: '南阳市',
        label: '南阳市',
        children: [
          { value: '宛城区', label: '宛城区' },
          { value: '卧龙区', label: '卧龙区' },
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
          { value: '白云区', label: '白云区' },
          { value: '黄埔区', label: '黄埔区' },
          { value: '番禺区', label: '番禺区' },
        ],
      },
      {
        value: '深圳市',
        label: '深圳市',
        children: [
          { value: '福田区', label: '福田区' },
          { value: '南山区', label: '南山区' },
          { value: '罗湖区', label: '罗湖区' },
          { value: '宝安区', label: '宝安区' },
          { value: '龙岗区', label: '龙岗区' },
          { value: '龙华区', label: '龙华区' },
        ],
      },
      {
        value: '东莞市',
        label: '东莞市',
        children: [
          { value: '南城街道', label: '南城街道' },
          { value: '东城街道', label: '东城街道' },
          { value: '莞城街道', label: '莞城街道' },
        ],
      },
      {
        value: '佛山市',
        label: '佛山市',
        children: [
          { value: '禅城区', label: '禅城区' },
          { value: '南海区', label: '南海区' },
          { value: '顺德区', label: '顺德区' },
        ],
      },
    ],
  },
  {
    value: '北京市',
    label: '北京市',
    children: [
      {
        value: '北京市',
        label: '北京市',
        children: [
          { value: '朝阳区', label: '朝阳区' },
          { value: '海淀区', label: '海淀区' },
          { value: '东城区', label: '东城区' },
          { value: '西城区', label: '西城区' },
          { value: '丰台区', label: '丰台区' },
          { value: '石景山区', label: '石景山区' },
          { value: '通州区', label: '通州区' },
          { value: '大兴区', label: '大兴区' },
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
        label: '上海市',
        children: [
          { value: '徐汇区', label: '徐汇区' },
          { value: '浦东新区', label: '浦东新区' },
          { value: '黄浦区', label: '黄浦区' },
          { value: '静安区', label: '静安区' },
          { value: '长宁区', label: '长宁区' },
          { value: '普陀区', label: '普陀区' },
          { value: '虹口区', label: '虹口区' },
          { value: '杨浦区', label: '杨浦区' },
          { value: '闵行区', label: '闵行区' },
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
          { value: '江汉区', label: '江汉区' },
          { value: '武昌区', label: '武昌区' },
          { value: '江岸区', label: '江岸区' },
          { value: '硚口区', label: '硚口区' },
          { value: '洪山区', label: '洪山区' },
          { value: '汉阳区', label: '汉阳区' },
        ],
      },
      {
        value: '宜昌市',
        label: '宜昌市',
        children: [
          { value: '西陵区', label: '西陵区' },
          { value: '伍家岗区', label: '伍家岗区' },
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
        ],
      },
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
          { value: '芙蓉区', label: '芙蓉区' },
          { value: '天心区', label: '天心区' },
          { value: '岳麓区', label: '岳麓区' },
          { value: '开福区', label: '开福区' },
          { value: '雨花区', label: '雨花区' },
        ],
      },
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
    ],
  },
  {
    value: '天津市',
    label: '天津市',
    children: [
      {
        value: '天津市',
        label: '天津市',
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
];
