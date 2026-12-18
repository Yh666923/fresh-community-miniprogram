const goodsApi = require('../../apis/goods');

Page({
  data: {
    category: '',
    keyword: '',
    sort: '',
    page: 1,
    pageSize: 10,
    total: 0,
    list: [],
    loading: false,
    finished: false
  },
  onLoad(options) {
    // 跳转方用了 encodeURIComponent，这里需要解码（不同基础库/模拟器行为不一致，做安全解码）
    const category = options.category ? safeDecode(options.category) : '';
    const keyword = options.keyword ? safeDecode(options.keyword) : '';
    if (category) {
      this.setData({ category });
      wx.setNavigationBarTitle({ title: category });
    }
    if (keyword) {
      this.setData({ keyword });
      wx.setNavigationBarTitle({ title: '搜索：' + keyword });
    }
    this.loadData(true);
  },
  onPullDownRefresh() {
    this.refresh();
    wx.stopPullDownRefresh();
  },
  onReachBottom() {
    this.loadMore();
  },
  refresh() {
    this.setData({ page: 1, list: [], finished: false });
    this.loadData(true);
  },
  loadData(reset) {
    if (this.data.loading || (this.data.finished && !reset)) return;
    this.setData({ loading: true });
    const params = {
      category: this.data.category,
      keyword: this.data.keyword,
      sort: this.data.sort,
      page: this.data.page,
      pageSize: this.data.pageSize
    };
    goodsApi.list(params)
      .then((res) => {
        const list = reset ? res.list : this.data.list.concat(res.list);
        const finished = this.data.page * this.data.pageSize >= res.total;
        this.setData({
          list,
          total: res.total,
          finished,
          page: this.data.page + 1,
          loading: false
        });
      })
      .catch(() => this.setData({ loading: false }));
  },
  loadMore() {
    if (!this.data.finished) this.loadData(false);
  },
  onInput(e) {
    this.setData({ keyword: e.detail.value });
  },
  onSearch() {
    this.refresh();
  },
  onSort(e) {
    this.setData({ sort: e.currentTarget.dataset.sort });
    this.refresh();
  }
});

function safeDecode(v) {
  if (!v || typeof v !== 'string') return v;
  if (!v.includes('%')) return v;
  try { return decodeURIComponent(v); } catch (e) { return v; }
}
