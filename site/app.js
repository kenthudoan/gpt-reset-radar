const $=id=>document.getElementById(id)
const paths={
 heart:'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',
 database:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
 git:'M9 21v-4c-5 2-5-2-7-2m13 6v-4c0-1-.3-1.5-1-2 3-.3 6-1 6-6 0-1-.3-2-1-3 .3-1 .3-2 0-3-1 0-2 0-4 1a13 13 0 0 0-6 0C7 3 6 3 5 3c-.3 1-.3 2 0 3-2 2-2 8 5 9-.7.5-1 1-1 2',
 refresh:'M20 11a8 8 0 1 0-2 7M20 4v7h-7',
 info:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v6m0-10v.4',
 radio:'M12 14a2 2 0 1 0 0-4 2 2 0 1 0 0 4M7.7 7.7a6 6 0 0 0 0 8.6m8.6 0a6 6 0 0 0 0-8.6M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14',
 x:'M3 3h5l13 18h-5zM3 21l7.5-8.5M14 10l6-7',
 arrow:'M5 19 19 5M6 5h13v13'
}
function icon(key,size=18){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
if (!window.snapshot) {
 $('updated').textContent='Không tải được dữ liệu. Hãy tải lại trang.'
 $('updated').parentNode.classList.add('warn')
 $('refresh').onclick=()=>location.reload()
} else {
const {rows,stats:s,sources,updated}=window.snapshot
const day=86400000
const local=t=>new Date(+new Date(t)+7*3600000).toISOString()
const date=t=>local(t).slice(0,10)
const stamp=t=>date(t).slice(8,10)+'/'+date(t).slice(5,7)+' '+local(t).slice(11,16)
const latest=rows.find(r=>r.done||r.plan)
const active=window.snapshot.activePlan ?? (latest?.plan && Date.parse(updated)-Date.parse(latest.time)<day)
const stale=Date.now()-Date.parse(updated)>6*3600000
const partial=Object.values(sources).includes(false)
$('updated').textContent=(stale?'Dữ liệu có thể đã cũ · ':partial?'Một số nguồn gặp lỗi · ':'Cập nhật lúc ')+stamp(updated)+' (UTC+7)'
$('updated').parentNode.classList.toggle('warn',stale||partial)
$('refresh').onclick=()=>location.reload()
const ratio=(a,b)=>Math.round(100*a/b)
const enough=active?s.plans>=5:s.days>=14
const probability=window.snapshot.probability ?? (active?ratio(s.hits,s.plans):ratio(s.activeDays,s.days))
$('rate').innerHTML=enough?probability+'<small>%</small>':'—'
$('badge').textContent=!enough?'Chưa đủ mẫu':active?'Có thông báo trước':'Tần suất thông thường'
$('basis').textContent=active?s.hits+' / '+s.plans+' thông báo có ghi nhận hoàn tất trong 24 giờ':s.activeDays+' / '+s.days+' ngày trọn vẹn có ghi nhận hoàn tất'
const titles={
 '2136595292728484104':'Đợt đặt lại Giáng sinh đầu tiên gần hoàn tất; đợt hai dự kiến có hiệu lực trước 07:00 ngày 27/12/2026',
 '2136547424890200433':'Đợt đặt lại Giáng sinh đầu tiên dự kiến có hiệu lực trước 04:00 ngày 26/12/2026',
 '2134413765903069224':'Hạn mức Codex đã được khôi phục về 100%',
 '2134162240869916889':'Đợt đặt lại hạn mức mới dự kiến có hiệu lực trước 07:00 ngày 20/12/2026',
 '2131602423676641488':'GPT-6.3 Astra ra mắt; việc đặt lại hạn mức đã có hiệu lực'
}
const id=r=>r?.url.split('/').pop()
$('summary').textContent=window.snapshot.forecastTitle || (active?'Gần đây có thông báo trước':'Chưa có thông báo trước mới')
$('detail').textContent=active?'Đăng thông báo lúc '+stamp(latest.time)+'  ·  '+latest.source.split('dẫn lại ').pop():'Chỉ để tham khảo; hãy kiểm tra mức sử dụng trên tài khoản để xác nhận.'
function modal(title,lines){
 const box=$('modal')
 box.replaceChildren()
 add(box,'h2',title)
 for(let line of lines)add(box,'p',line)
 document.querySelector('dialog').showModal()
}
function add(parent,tag,text,cls){
 const el=document.createElement(tag)
 if(text)el.textContent=text
 if(cls)el.className=cls
 parent.append(el)
 return el
}
$('why').onclick=()=>modal('Cách tính tỷ lệ đặt lại tham khảo',[
 'Dựa trên thông tin tại lần thu thập gần nhất. Nếu thông báo trước mới nhất còn hiệu lực và chưa đủ 24 giờ kể từ lúc đăng, hiển thị tỷ lệ thông báo lịch sử có ghi nhận hoàn tất trong 24 giờ.',
 'Mẫu lịch sử lấy từ kho lưu trữ Codex của Retro AI Tracker. Trong '+s.plans+' thông báo đã được theo dõi đủ 24 giờ, có '+s.hits+' thông báo có ghi nhận hoàn tất. Ghép theo thời điểm đăng; một ghi nhận hoàn tất có thể tương ứng nhiều thông báo trước.',
 'Khi không có thông báo trước còn hiệu lực, hiển thị tỷ lệ ngày ghi nhận hoàn tất trong '+s.days+' ngày trọn vẹn gần nhất theo giờ Việt Nam ('+s.activeDays+' ngày). Hai cách tính lần lượt cần ít nhất 5 thông báo hoặc 14 ngày.',
 'Khi tỷ lệ trên trang chủ đạt 70%, hệ thống có thể gửi cảnh báo ngay cả khi chưa có thông báo trước. Thông báo rõ ràng không bị giới hạn bởi ngưỡng này; mỗi đợt chỉ tự động nhắc một lần.',
 'Kho lưu trữ có thể bỏ sót hoặc cập nhật chậm. Không tính lượt đặt lại có thể tích lũy để đổi sau. Tỷ lệ theo sự cố, ngày lễ và bản phát hành được tính riêng, không cộng với tỷ lệ sau thông báo và không bảo đảm hạn mức của tài khoản cá nhân được đặt lại.'
])
$('sources').onclick=()=>modal('Nguồn dữ liệu',Object.entries(sources).map(([name,status])=>name+'　·　'+(status===null?'Chưa cấu hình':status?'Thu thập thành công':'Thu thập thất bại')).concat('Nội dung dẫn lại lấy từ kho lưu trữ bên thứ ba; mở bài đăng gốc để đối chiếu. Lịch phân loại theo thời điểm đăng (UTC+7).'))
let month=date(updated).slice(0,7),selected='',filter='all',limit=6
function shift(n){
 const d=new Date(month+'-01T00:00Z')
 d.setUTCMonth(d.getUTCMonth()+n)
 return d.toISOString().slice(0,7)
}
function calendar(){
 const [y,m]=month.split('-').map(Number)
 $('month').textContent='Tháng '+m+'/'+y
 $('next').disabled=month>=date(updated).slice(0,7)
 $('prev').disabled=month<=date(rows.at(-1)?.time||updated).slice(0,7)
 const grid=$('days')
 grid.replaceChildren()
 for(let w of ['T2','T3','T4','T5','T6','T7','CN'])add(grid,'span',w)
 for(let n=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;n;n--)add(grid,'span')
 for(let n=1;n<=new Date(Date.UTC(y,m,0)).getUTCDate();n++){
  const key=month+'-'+String(n).padStart(2,'0')
  const events=rows.filter(r=>date(r.time)===key)
  const btn=add(grid,'button',n,key===selected?'selected':key===date(updated)?'today':'')
  btn.disabled=!events.length
  btn.title=key+' · '+events.length+' mục tin'
  const dots=add(btn,'div')
  if(events.some(r=>r.plan))add(dots,'em')
  if(events.some(r=>r.done))add(dots,'em','','done')
  btn.onclick=()=>{selected=selected===key?'':key;filter='all';render()}
 }
}
function feed(){
 const items=rows.filter(r=>(!selected||date(r.time)===selected)&&(filter==='all'||r[filter]))
 $('count').textContent=items.length
 $('clear').hidden=!selected
 $('clear').textContent=selected+'  × Bỏ lọc ngày'
 document.querySelectorAll('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.filter===filter))
 const box=$('posts')
 box.replaceChildren()
 if(!items.length)add(box,'p','Không có tin phù hợp. Hãy chọn ngày khác hoặc xem tất cả.')
 for(const r of items.slice(0,limit)){
  const post=add(box,'article','','post')
  const x=r.url.startsWith('https://x.com/')
  add(post,'i').innerHTML=icon(x?'x':'radio',20)
  const content=add(post,'div')
  const meta=add(content,'div','','meta')
  add(meta,'b',r.source.split('dẫn lại ').pop().replace('X ',''))
  if(r.archive)add(meta,'span','Retro AI Tracker dẫn lại')
  if(r.plan)add(meta,'mark','Thông báo trước')
  if(r.done)add(meta,'mark','Đã đặt lại','done')
  if(!r.done&&!r.plan)add(meta,'mark','Thông tin liên quan')
  add(meta,'time',stamp(r.time))
  add(content,'h3',titles[id(r)]||(r.done?'Ghi nhận hoàn tất đặt lại hạn mức Codex':r.plan?'Thông báo trước về đợt đặt lại hạn mức mới':'Thông tin liên quan đến đặt lại hạn mức'))
  add(content,'p','Nguyên văn: '+r.quote)
  const a=add(post,'a','Bài gốc')
  a.setAttribute('aria-label','Xem nguyên văn '+stamp(r.time))
  a.innerHTML+=icon('arrow',16)
  a.href=r.url;a.target='_blank';a.rel='noopener noreferrer'
 }
 $('more').hidden=limit>=items.length
}
function render(){limit=6;calendar();feed()}
$('prev').onclick=()=>{month=shift(-1);selected='';render()}
$('next').onclick=()=>{month=shift(1);selected='';render()}
$('clear').onclick=()=>{selected='';render()}
$('more').onclick=()=>{limit+=6;feed()}
document.querySelectorAll('[data-filter]').forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;limit=6;feed()})
render()

const eventData=window.snapshot.events
const categories=[
 ['outages','Sự cố dịch vụ','Các trường hợp suy giảm hiệu năng, gián đoạn một phần hoặc toàn bộ trên trang trạng thái OpenAI, bao gồm mọi dịch vụ. Loại trùng theo ID sự cố và tính từ lúc bất thường đầu tiên.'],
 ['holidays','Ngày lễ lớn','Tính từ 00:00 theo giờ Thái Bình Dương của Hoa Kỳ. Gồm Tết Dương lịch, Quốc khánh Hoa Kỳ, Lễ Lao động Hoa Kỳ, Halloween, Lễ Tạ ơn Hoa Kỳ và Giáng sinh.'],
 ['releases','Ra mắt phiên bản lớn','Tính từ thời điểm OpenAI đăng tin. Khớp tiêu đề thông báo ra mắt bắt đầu bằng Introducing GPT kèm số phiên bản và thông báo ra mắt thế hệ mô hình GPT mới, kể cả các biến thể.']
]
$('method').onclick=()=>modal('Cách tính',[
 'Chỉ tính các sự kiện nằm trong phạm vi kho lưu trữ và đã qua đủ 24 giờ. Nếu có ít nhất một ghi nhận hoàn tất đặt lại hạn mức Codex sau thời điểm bắt đầu sự kiện đến hết giờ thứ 24 (bao gồm mốc kết thúc), tính là một lần có ghi nhận. Sự kiện chưa đủ 24 giờ chưa được tính.',
 ...categories.map(([,name,description])=>name+' · '+description),
 'Phạm vi lịch sử của mỗi nguồn khác nhau. Kho lưu trữ có thể bỏ sót hoặc chậm; một thông báo hoàn tất có thể tương ứng nhiều sự kiện. Dưới 10 mẫu được ghi là ít mẫu.'
])
function showEvents(group,name,description){
 modal(name+' · Ghi nhận trong 24 giờ',[description,'Thời gian theo giờ Việt Nam (UTC+7). Chỉ hiển thị ghi nhận hoàn tất đầu tiên sau mỗi sự kiện. Tên sự cố và bản phát hành giữ nguyên theo nguồn.'])
 const box=$('modal')
 const list=add(box,'div','','event-list')
 for(const item of group.items){
  const entry=add(list,'div')
  const title=add(entry,item.url?'a':'b',item.name+(item.url?' ↗':''))
  if(item.url){title.href=item.url;title.target='_blank';title.rel='noopener noreferrer'}
  const line=add(entry,'div')
  add(line,'time',stamp(item.time).replace(' ','/'+date(item.time).slice(0,4)+' '))
  if(item.reset){
   const link=add(line,'a','Đặt lại '+stamp(item.reset)+' ↗')
   link.href=item.link;link.target='_blank';link.rel='noopener noreferrer'
  }else add(line,'span',item.pending?'Đang theo dõi':'Chưa ghi nhận hoàn tất')
 }
 if(!group.items.length)add(list,'p','Không có sự kiện tương ứng trong phạm vi lưu trữ.')
 document.querySelector('dialog').scrollTop=0
}
for(const [key,name,description] of categories){
 const group=eventData?.[key]
 const btn=add($('groups'),'button')
 const top=add(btn,'div','','row')
 add(top,'b',name)
 const value=group?.total?Number((group.hits/group.total*100).toFixed(1)):null
 add(top,'b',value===null?'—':value+'%','percent')
 const track=add(btn,'div','','track')
 add(track,'div').style.width=(value||0)+'%'
 const foot=add(btn,'div','','row')
 if(!group){add(foot,'span','Chưa có dữ liệu');btn.disabled=true;continue}
 const pending=group.items.length-group.total
 add(foot,'span',group.total?group.hits+' / '+group.total+' sự kiện'+(group.total<10?' · Ít mẫu':''):'Chưa có mẫu đủ 24 giờ')
 add(foot,'span','Xem chi tiết ›','view')
 if(pending)add(btn,'span',pending+' sự kiện đang theo dõi')
 btn.onclick=()=>showEvents(group,name,description)
}
}
if(window.snapshot) renderResetHistory(window.snapshot)

function renderResetHistory({rows,updated}){
 const dayMs=86400000
 const dayOf=t=>Math.floor((Date.parse(t)+7*3600000)/dayMs)
 const archive=rows.filter(row=>row.archive)
 const dates=new Set(archive.filter(row=>row.done).map(row=>dayOf(row.time)))
 const end=dayOf(updated)
 const start=Math.max(end-89,Math.min(...archive.map(row=>dayOf(row.time)))+6)
 if(end<=start)return
 const label=d=>new Date(d*dayMs).toISOString().slice(0,10).split('-').slice(1).reverse().join('/')
 const series=Array.from({length:end-start+1},(_,i)=>{
   let count=0
   for(let j=0;j<7;j++)if(dates.has(start+i-j))count++
   return count
 })
 const max=Math.max(2,...series)
 const x=i=>20+296*i/(series.length-1)
 const y=v=>119-105*v/max
 const points=series.map((v,i)=>x(i)+','+y(v)).join(' ')
 const chart=$('history')
 chart.innerHTML='<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#2ee6ff" stop-opacity=".48"/><stop offset="1" stop-color="#298cff" stop-opacity=".03"/></linearGradient></defs>'
 for(let i=0;i<=max;i++){
  chart.innerHTML+='<path d="M20 '+y(i)+'H316" stroke="#39617a" stroke-opacity=".65" stroke-dasharray="3 4"/><text x="1" y="'+(y(i)+4)+'" font-size="11" fill="#9dafc7">'+i+'</text>'
 }
 chart.innerHTML+='<polygon points="20,119 '+points+' 316,119" fill="url(#wash)"/>'+
  '<polyline points="'+points+'" stroke="#55e6ff" stroke-width="2" fill="none" stroke-linejoin="round"/>'+
  '<g id="focusDay"><line y1="6" y2="120" stroke="#97eaff" stroke-dasharray="3 3"/><circle r="8" fill="#52e5ff44"/><circle r="3.5" fill="#c6ffff" stroke="#15dcff"/></g>'
 const slider=$('cursor')
 slider.max=series.length-1
 slider.value=slider.max
 slider.oninput=()=>{
  const i=Number(slider.value)
  const focus=$('focusDay')
  focus.setAttribute('transform','translate('+x(i)+' 0)')
  focus.querySelectorAll('circle').forEach(c=>c.setAttribute('cy',y(series[i])))
  const value=label(start+i)+' · '+series[i]+'/7 ngày đặt lại'
  $('readout').textContent=value
  slider.setAttribute('aria-valuetext',value)
 }
 slider.oninput()
 for(const d of [start,Math.floor((start+end)/2),end]){
  const span=document.createElement('span')
  span.textContent=label(d)
  $('dates').append(span)
 }
 chart.closest('.trend').hidden=false
}
