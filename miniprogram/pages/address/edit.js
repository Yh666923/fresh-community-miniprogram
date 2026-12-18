const addressApi = require('../../apis/address');
const { isPhone } = require('../../utils/validator');

Page({
  data: {
    id: '',
    receiver: '',
    phone: '',
    region: '',
    detail: '',
    isDefault: false
  },
  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id });
      this.load(options.id);
    }
  },
  load(id) {
    addressApi.list()
      .then((list) => {
        const a = list.find((x) => x.id === Number(id));
        if (a) this.setData({ receiver: a.receiver, phone: a.phone, region: a.region, detail: a.detail, isDefault: !!a.isDefault });
      })
      .catch(() => {});
  },
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },
  onDefault(e) {
    this.setData({ isDefault: e.detail.value });
  },
  onSave() {
    const { receiver, phone, region, detail, isDefault } = this.data;
    if (!receiver.trim()) { wx.showToast({ title: '请填写收货人', icon: 'none' }); return; }
    if (!isPhone(phone)) { wx.showToast({ title: '手机号格式不正确', icon: 'none' }); return; }
    if (!region.trim() || !detail.trim()) { wx.showToast({ title: '请填写完整地址', icon: 'none' }); return; }
    const payload = { receiver: receiver.trim(), phone, region: region.trim(), detail: detail.trim(), isDefault };
    const task = this.data.id ? addressApi.update(this.data.id, payload) : addressApi.add(payload);
    wx.showLoading({ title: '保存中' });
    task
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '已保存', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 700);
      })
      .catch(() => wx.hideLoading());
  }
});
