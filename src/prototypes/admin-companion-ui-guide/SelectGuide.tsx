import { useState } from 'react'
import { ChevronDown, ChevronRight, ImagePlus, X } from 'lucide-react'
import '@/prototypes/game-companion-client/style.css'
import '@/prototypes/game-companion-client/high-fidelity.css'
import './select-guide.css'
import stickerOne from '@/prototypes/game-companion-client/assets/emoji/加油@3x.webp'
import stickerTwo from '@/prototypes/game-companion-client/assets/emoji/喜欢@3x.webp'

const matchColumns = [['默契排位', '轻松娱乐', '战术陪练'], ['进阶场', '标准场'], ['小时服务 · 160 金豆', '局服务 · 80 金豆']]
const checkoutColumns = [['无畏契约', '英雄联盟'], ['默契排位', '轻松娱乐'], ['进阶场', '标准场'], ['小时服务 · 160 金豆', '局服务 · 80 金豆']]

export function SelectGuide() {
  const [selected, setSelected] = useState('全部接单状态')
  const [match, setMatch] = useState([0, 0, 0])
  const [checkout, setCheckout] = useState([0, 0, 0, 0])
  const [images, setImages] = useState([{ id: 'sample-1', src: stickerOne }, { id: 'sample-2', src: stickerTwo }])
  const addImages = (files: FileList | null) => {
    if (!files) return
    Array.from(files).filter(file => file.type.startsWith('image/')).forEach(file => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') setImages(current => [...current, { id: `${file.name}-${Date.now()}-${Math.random()}`, src: reader.result as string }])
      }
      reader.readAsDataURL(file)
    })
  }
  return <div className="select-guide" data-prototype-palette="high-fidelity">
    <div className="guide-section-title"><h2>下拉选择框</h2><span>客户端筛选控件</span></div>
    <div className="select-guide__grid"><section className="select-guide__card"><h3>默认与展开</h3><div className="select-guide__surface game-companion-client"><div className="directory-select select-guide__dropdown"><button type="button" className="directory-select__trigger" aria-label="接单状态"><span>{selected}</span><ChevronDown size={16} /></button><div className="directory-select__menu select-guide__menu" role="listbox" aria-label="接单状态">{['全部接单状态', '接单中', '服务中', '暂不接单'].map(option => <button type="button" role="option" aria-selected={selected === option} className={`directory-select__option${selected === option ? ' is-selected' : ''}`} key={option} onClick={() => setSelected(option)}>{option}</button>)}</div></div></div><p>触发框高 38 px、圆角 10 px、水平内边距 12 px；白底 #FFFFFF，文字 #4E5969，图标 16 px。菜单距触发框 6 px，圆角 10 px，内边距 4 px，最大高 280 px；选中为与级联选择器一致的黄色液态玻璃，悬停保持浅灰反馈，溢出滚动。</p></section>
    <section className="select-guide__card"><h3>一键匹配 · 选择服务</h3><div className="select-guide__surface game-companion-client"><button type="button" className="match-service-trigger" aria-expanded="false"><span>请选择您想要下单的服务</span><ChevronDown size={16} /></button><button type="button" className="match-service-trigger" aria-invalid="true"><span>请选择您想要下单的服务</span><ChevronDown size={16} /></button></div><p>最小高 36 px、圆角 6 px、内边距 7 × 10 px；错误边框 #D9363E。展开时箭头旋转 180°，焦点显示描边与光圈。</p></section></div>
    <div className="guide-section-title"><h2>级联选择器</h2><span>选项可点击查看选中状态</span></div>
    <div className="select-guide__grid"><section className="select-guide__card"><h3>一键匹配 · 三级</h3><div className="select-guide__surface game-companion-client"><div className="match-panel select-guide__match"><div className="match-service-cascade select-guide__cascade">{matchColumns.map((column, i) => <section className="match-service-cascade__column" key={i}>{column.map((label, j) => <button type="button" className={`match-service-cascade__option${match[i] === j ? ' is-selected' : ''}`} key={label} onClick={() => setMatch(current => current.map((value, n) => n === i ? j : value))}><span>{label}</span>{i < 2 && <ChevronRight size={13} />}</button>)}</section>)}</div></div></div><p>玩法 / 等级 / 服务三列；浮层圆角 7 px，列内边距 7 px，单项最小高 32 px，列高 124–190 px，超出独立滚动。选中为黄色渐变及 #E6B800 内描边。</p></section>
    <section className="select-guide__card"><h3>下单结算 · 四级</h3><div className="select-guide__surface game-companion-client"><div className="checkout-order-page"><div className="checkout-service-picker__panel select-guide__checkout"><div className="checkout-cascader">{checkoutColumns.map((column, i) => <div className="checkout-cascader__column" key={i}>{column.map((label, j) => <button type="button" role="option" aria-selected={checkout[i] === j} className={`checkout-cascader__option${checkout[i] === j ? ' is-selected' : ''}${i === 3 ? ' checkout-cascader__option--service' : ''}`} key={label} onClick={() => setCheckout(current => current.map((value, n) => n === i ? j : value))}>{i === 3 ? <><span>服务</span><strong>{label.split(' · ')[1]}</strong></> : <><span>{label}</span>{i < 3 && <ChevronRight size={14} />}</>}</button>)}</div>)}</div></div></div></div><p>游戏 / 玩法 / 等级 / 服务四列；面板宽 520 px（受视口限制）、圆角 8 px；选项最小高 32 px，列内边距 7 px，列表高 124–190 px。服务价格右对齐、红字；已选服务采用一键匹配相同的黄色液态玻璃选中态。</p></section></div>
    <p className="select-guide__note">下单结算级联示例保留 520 px 原始宽度，空间不足时可横向滚动；按游戏、玩法、等级和服务逐级选择，选择后关闭面板。</p>
    <div className="guide-section-title"><h2>图片上传</h2><span>默认入口与已上传预览</span></div>
    <div className="select-guide__grid"><section className="select-guide__card"><h3>图片附件</h3><div className="select-guide__surface game-companion-client"><div className="select-guide__image-list">{images.map((image, index) => <div className="select-guide__image" key={image.id}><img src={image.src} alt={`已上传图片 ${index + 1}`} /><button type="button" aria-label={`移除图片 ${index + 1}`} onClick={() => setImages(current => current.filter(item => item.id !== image.id))}><X size={12} /></button></div>)}<label className="select-guide__image-add"><ImagePlus size={16} /><span>添加图片</span><input type="file" accept="image/*" multiple aria-label="添加图片" onChange={event => { addImages(event.currentTarget.files); event.currentTarget.value = '' }} /></label></div></div><p>缩略图与添加入口均为 56 × 56 px；图片铺满容器并裁切，白底细边框、4 px 圆角。右上角圆形按钮移除已选图片；添加入口使用虚线边框与图片加号图标，支持点击选择图片。</p></section></div>
  </div>
}
