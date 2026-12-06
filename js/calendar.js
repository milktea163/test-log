function updateTestDate(v){
  const previousDb=cloneDb();

  db.testDate=v||'';

  if(!saveDbMutation(previousDb)){
    updateCountdown();
    return;
  }

  updateCountdown();
}
function formatDateJP(key){
 if(!key)return '';
 const d=parseDateKey(key);
 const w=['日','月','火','水','木','金','土'][d.getDay()];
 return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日（${w}）`;
}


function updateCountdown(){
  const d=document.getElementById('countdownDisplay');
  const name=document.getElementById('nextTestName');
  const date=document.getElementById('nextTestDate');
  const today=dateKey();

  const candidates=(db.testPeriods||[])
    .filter(x=>x.start&&x.end&&x.end>=today)
    .sort((a,b)=>a.start.localeCompare(b.start));

  const next=candidates[0]||null;

  if(!next){
    name.innerText='テスト日程未登録';
    d.innerText='まずは登録しましょう';
    date.innerText='';
  }else{
    name.innerText=next.name;
    date.innerText=formatDateJP(next.start)+
      (next.end!==next.start?` ～ ${formatDateJP(next.end)}`:'');

    const diff=Math.floor(
      (parseDateKey(next.start)-parseDateKey(today))/86400000
    );

    d.innerText=diff>0
      ?`あと ${diff} 日！`
      :diff===0
        ?'🎉 テスト期間スタート！'
        :'テスト期間中';
  }

  renderNextTestInfo();
}

/* 次のテスト情報 */
function renderNextTestInfo(){

  const root=document.getElementById('calendarNextTestInfo');
  if(!root)return;

  const today=dateKey();

  const next=(db.testPeriods||[])
    .filter(t=>t.start&&t.end&&t.end>=today)
    .sort((a,b)=>a.start.localeCompare(b.start))[0];

  if(!next){
    root.innerHTML=
      '<div class="calendar-next-empty">' +
      '<div class="calendar-next-empty-icon">📅</div>' +
      '<strong>テスト日程がありません</strong>' +
      '<p class="small">右上の＋ボタンから日程を登録できます。</p>' +
      '</div>';
    return;
  }

  const diff=Math.floor(
    (parseDateKey(next.start)-parseDateKey(today))/86400000
  );

  const subjectCount=(next.subjectIds||[])
    .filter(id=>db.subjects.some(s=>s.id===id))
    .length;

  const status=diff>0
    ?`あと ${diff} 日`
    :diff===0
      ?'今日からスタート'
      :'テスト期間中';

  root.innerHTML=`
    <div class="calendar-next-name">${escapeHTML(next.name)}</div>
    <div class="calendar-next-countdown">${status}</div>

    <div class="calendar-next-detail">
      <div>
        <span>開始日</span>
        <strong>${escapeHTML(formatDateJP(next.start))}</strong>
      </div>
      <div>
        <span>終了日</span>
        <strong>${escapeHTML(formatDateJP(next.end))}</strong>
      </div>
      <div>
        <span>対象教科</span>
        <strong>${subjectCount} 教科</strong>
      </div>
    </div>
  `;
}

/* ========================================
   日程登録モーダル：操作性改善
======================================== */

// モーダルを開く前のフォーカス位置を保存
let scheduleModalReturnFocus = null;

// モーダルを開く
function openScheduleModal(){

  const modal=document.getElementById('scheduleModal');
  const nameInput=document.getElementById('test-period-name');

  // 開く前に操作していたボタンを記録
  const active=document.activeElement;

  scheduleModalReturnFocus=
    active instanceof HTMLElement && active!==document.body
      ?active
      :null;

  modal?.classList.add('open');

  // 終了日の選択範囲を更新
  updateScheduleEndMin();

  // テスト名の入力欄にフォーカス
  nameInput?.focus();
}

// モーダルを閉じる
function closeScheduleModal(){

  const modal=document.getElementById('scheduleModal');

  modal?.classList.remove('open');

  // 開く前のボタンにフォーカスを戻す
  if(scheduleModalReturnFocus?.isConnected){
    scheduleModalReturnFocus.focus();
  }

  scheduleModalReturnFocus=null;
}

// 開始日に合わせて終了日の選択範囲を更新
function updateScheduleEndMin(){

  const start=document.getElementById('test-start');
  const end=document.getElementById('test-end');

  if(!start||!end)return;

  // 終了日は開始日以降に限定
  end.min=start.value||'';

  // 開始日より前の終了日が入力済みなら解除
  if(start.value&&end.value&&end.value<start.value){
    end.value='';
  }
}

function renderCalendar(){
 renderRecordTestSelect();renderTestSubjectSettings(document.getElementById('subject-test-select')?.value||db.activeRecordTestId);
 const grid=document.getElementById('cal-grid');grid.innerHTML='';const y=calViewDate.getFullYear(),m=calViewDate.getMonth();
 document.getElementById('cal-month-title').innerText=`${y}年 ${m+1}月`;
 const first=new Date(y,m,1).getDay(),last=new Date(y,m+1,0).getDate();for(let i=0;i<first;i++)grid.appendChild(document.createElement('div'));
 for(let d=1;d<=last;d++){
  const dt=new Date(y,m,d);
const key=dateKey(dt);
const el=document.createElement('button');

el.type='button';
el.className='cal-day';
el.textContent=d;
el.onclick=()=>openDayDetail(key);

// 読み上げ機能向けの日付情報
const weekdays=['日','月','火','水','木','金','土'];

el.setAttribute(
  'aria-label',
  `${y}年${m+1}月${d}日（${weekdays[dt.getDay()]}曜日）の勉強記録を表示`
);

// 今日の日付を読み上げ機能に伝える
if(key===dateKey()){
  el.setAttribute('aria-current','date');
}
  if(key===dateKey())el.classList.add('today');if(db.history[key]||Object.values(db.testHistory||{}).some(th=>th[key]))el.classList.add('has-data');
  let test=false,cls='';
  db.testPeriods.forEach(t=>{const s=parseDateKey(t.start),e=parseDateKey(t.end);s.setHours(0,0,0,0);e.setHours(23,59,59,999);const diff=Math.round((dt-s)/86400000);if(dt>=s&&dt<=e)test=true;else if(diff>=-7&&diff<=-1&&db.countdownDisplayPeriod>=1)cls='w1';else if(diff>=-14&&diff<=-8&&db.countdownDisplayPeriod>=2&&!cls)cls='w2';else if(diff>=-21&&diff<=-15&&db.countdownDisplayPeriod>=3&&!cls)cls='w3'});
  if(test)el.classList.add('test');else if(cls)el.classList.add(cls);grid.appendChild(el)
 }

 renderMonthlyStudySummary();
}


/* ========================================
   表示中の月の勉強まとめ
======================================== */


function renderMonthlyStudySummary(){

  const year=calViewDate.getFullYear();
  const month=calViewDate.getMonth();

  const lastDay=new Date(year,month+1,0).getDate();

  let totalSeconds=0;
  let studyDays=0;
  const subjectTotals={};

  db.subjects.forEach(subject=>{
    subjectTotals[subject.id]=0;
  });

  // 表示中の月の通常記録だけを集計
  for(let day=1;day<=lastDay;day++){

    const key=dateKey(new Date(year,month,day));
    const normalLogs=db.history?.[key]||{};

    let dailyTotal=0;

    Object.entries(normalLogs).forEach(([id,seconds])=>{

      const value=Number(seconds);

      if(!Number.isFinite(value)||value<=0)return;

      dailyTotal+=value;

      if(subjectTotals[id]!==undefined){
        subjectTotals[id]+=value;
      }

    });

    totalSeconds+=dailyTotal;

    if(dailyTotal>0){
      studyDays++;
    }
  }

  const totalMinutes=Math.floor(totalSeconds/60);

  const averageMinutes=studyDays
    ?Math.round(totalMinutes/studyDays)
    :0;

  const topSubject=db.subjects
    .filter(subject=>subjectTotals[subject.id]>0)
    .sort((a,b)=>
      subjectTotals[b.id]-subjectTotals[a.id]
    )[0];

  function formatStudyTime(minutes){

    const hours=Math.floor(minutes/60);
    const mins=minutes%60;

    if(hours===0)return `${mins}分`;
    if(mins===0)return `${hours}時間`;

    return `${hours}時間${mins}分`;
  }

  const period=document.getElementById('monthlyStudyPeriod');
  const time=document.getElementById('monthlyStudyTime');
  const days=document.getElementById('monthlyStudyDays');
  const average=document.getElementById('monthlyStudyAverage');
  const top=document.getElementById('monthlyStudyTopSubject');

  if(!period||!time||!days||!average||!top)return;

  period.textContent=`${year}年${month+1}月の記録`;

  time.textContent=formatStudyTime(totalMinutes);
  days.textContent=`${studyDays}日`;
  average.textContent=formatStudyTime(averageMinutes);

  top.textContent=topSubject
    ?`${topSubject.icon||'📚'} ${topSubject.name}`
    :'まだ記録なし';
}

function changeMonth(n){

  const year=calViewDate.getFullYear();
  const month=calViewDate.getMonth()+n;

  // 必ず移動先の月の1日を基準にする
  calViewDate=new Date(year,month,1);

  renderCalendar();
}

function openDayDetail(key){

 const logs={...(db.history?.[key]||{})};
 const d=parseDateKey(key);

 // 通常記録とテスト専用記録を合算した当日の勉強時間
 const total=Math.floor(totalForDate(key)/60);

 // テスト専用記録を教科別に加算
 Object.values(db.testHistory||{}).forEach(th=>{

  Object.entries(th[key]||{}).forEach(([sid,sec])=>{

   logs[sid]=
    (Number(logs[sid])||0)+(Number(sec)||0);

  });

 });

 // 通常記録とテスト専用記録の両方から日付を取得
 const allDates=new Set([
  ...Object.keys(db.history||{}),
  ...Object.values(db.testHistory||{}).flatMap(th=>
   Object.keys(th||{})
  )
 ]);

 // 表示中の日付と同じ月の累計を計算
 let month=0;

 allDates.forEach(k=>{

  const x=parseDateKey(k);

  if(
   x.getFullYear()===d.getFullYear()&&
   x.getMonth()===d.getMonth()
  ){
   month+=totalForDate(k);
  }

 });

 // 詳細画面を作成
 let h=`
  <div class="card">
   <div class="stat-big">${total}分</div>
   <p>この日の勉強時間</p>
  </div>
  <div class="card">
   <h3>📚 教科別</h3>
 `;

 let has=false;

 db.subjects.forEach(s=>{

  if(logs[s.id]){

   has=true;

   h+=`
    <p>
     <strong style="color:${escapeHTML(s.color)}">
      ${escapeHTML(s.icon)} ${escapeHTML(s.name)}
     </strong>
     ：${Math.floor(logs[s.id]/60)}分
    </p>
   `;

  }

 });

 if(!has){
  h+='<p class="small">この日の勉強記録はありません。</p>';
 }

 h+=`
  </div>
  <div class="card">
   <h3>📅 ${d.getMonth()+1}月の累計</h3>
   <div class="stat-big" style="color:var(--blue2)">
    ${Math.floor(month/60)}分
   </div>
  </div>
 `;

 document.getElementById('day-title').innerText=
  `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日の記録`;

 document.getElementById('day-content').innerHTML=h;

 document.getElementById('dayModal').classList.add('open');
}


function addTestPeriod(){

  const n=document.getElementById('test-period-name').value.trim();
  const s=document.getElementById('test-start').value;
  const e=document.getElementById('test-end').value;
    

  if(!n||!s||!e){
    return alert('テスト名・開始日・終了日を入力してください。');
  }

  if(e<s){
    return alert('終了日は開始日以降にしてください。');
  }

  const previousDb=cloneDb();

  const t={
    id:`test_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
    name:n,
    start:s,
    end:e,
    subjectIds:db.subjects.map(x=>x.id),
    reflections:{}
  };

  db.testPeriods.push(t);

  db.testPeriods.sort(
    (a,b)=>(a.start||'').localeCompare(b.start||'')
  );

  if(!db.activeRecordTestId){
    db.activeRecordTestId=t.id;
  }

  if(!saveDbMutation(previousDb)){
    renderReflectionList();
    updateCountdown();
    return;
  }
　  closeScheduleModal();

  renderRecordTestSelect();
  renderTestSubjectSettings(t.id);
  renderSubjectButtons();

  document.getElementById('test-period-name').value='';
  document.getElementById('test-start').value='';
  document.getElementById('test-end').value='';

  renderCalendar();
  updateCountdown();
  renderReflectionList();

  showToast('テスト日程を登録しました！');
}

function updateCountdownPeriod(v){

  const previousDb=cloneDb();

  db.countdownDisplayPeriod=Number(v);

  if(!saveDbMutation(previousDb)){
    return;
  }

  renderCalendar();
}

/* ========================================
   振り返り画面：1画面レイアウト
======================================== */

let reflectionSelectedTestId = '';
let reflectionSelectedSubjectId = '';

function openReportModal(){
  showScreen('reflection');
  renderReflectionList();
}


/* 振り返り画面の描画 */
function renderReflectionList(){

  const root=document.getElementById('reflection-list');
  if(!root)return;

  const tests=db.testPeriods||[];

  if(!tests.length){
    reflectionSelectedTestId='';
    reflectionSelectedSubjectId='';

    root.innerHTML=`
      <div class="reflection-empty">
        <div class="reflection-empty-icon">📅</div>
        <strong>まだテスト日程がありません</strong>
        <p>カレンダーからテスト日程を登録すると、ここで振り返りができます。</p>
        <button class="primary" onclick="goCalendarRegister()">
          ＋ テスト日程を登録
        </button>
      </div>
    `;
    return;
  }

  if(!tests.some(t=>t.id===reflectionSelectedTestId)){
    reflectionSelectedTestId=tests[0].id;
    reflectionSelectedSubjectId='';
  }

  const options=tests.map(t=>`
    <option value="${escapeHTML(t.id)}"
      ${t.id===reflectionSelectedTestId?'selected':''}>
      ${escapeHTML(t.name)}
    </option>
  `).join('');

  root.innerHTML=`
    <div class="reflection-top-layout">

      <div class="reflection-test-select-card">
        <label for="reflectionTestSelect">
          📝 振り返るテスト
        </label>

        <select id="reflectionTestSelect">
          ${options}
        </select>

        <p class="reflection-selector-date"
          id="reflectionTestDate"></p>
      </div>

      <div id="reflectionTopSummary"></div>

    </div>

    <div id="reflectionDetailContent"></div>
  `;

  document.getElementById('reflectionTestSelect')
    .addEventListener('change',function(){

      reflectionSelectedTestId=this.value;
      reflectionSelectedSubjectId='';

      renderReflectionDetail(this.value);
    });

  renderReflectionDetail(reflectionSelectedTestId);
}


/* 選択したテストの内容を表示 */
function renderReflectionDetail(id){

  const root=document.getElementById('reflectionDetailContent');
  const dateRoot=document.getElementById('reflectionTestDate');
  const summaryRoot=document.getElementById('reflectionTopSummary');

  if(!root)return;

  const t=db.testPeriods.find(x=>x.id===id);

  if(!t){
    root.innerHTML='<div class="empty">テストが見つかりません。</div>';
    return;
  }

  t.reflections??={};

  const totals=getTestSubjectStudyTotals(t);
  const subjects=subjectsForTest(t);

  const totalSeconds=subjects.reduce(
    (sum,s)=>sum+(totals[s.id]||0),
    0
  );

  const totalMinutes=Math.floor(totalSeconds/60);
  const totalHours=Math.floor(totalMinutes/60);
  const remainMinutes=totalMinutes%60;

  const totalTime=totalHours
    ?`${totalHours}時間${remainMinutes}分`
    :`${remainMinutes}分`;

  if(dateRoot){
    dateRoot.textContent=
      `${formatDateJP(t.start)} ～ ${formatDateJP(t.end)}`;
  }

  // 上部の勉強結果
  if(summaryRoot){
    summaryRoot.innerHTML=`
      <div class="reflection-top-stats">

        <div class="reflection-top-stat">
          <span>⏱️ 総勉強時間</span>
          <strong>${totalTime}</strong>
        </div>

        <div class="reflection-top-stat">
          <span>📚 対象教科</span>
          <strong>${subjects.length}教科</strong>
        </div>

      </div>
    `;
  }

  // 教科別勉強時間
  let subjectRows='';

  subjects.forEach(s=>{

    const seconds=totals[s.id]||0;
    const minutes=Math.floor(seconds/60);
    const hours=Math.floor(minutes/60);
    const remain=minutes%60;

    const timeLabel=hours
      ?`${hours}時間${remain}分`
      :`${minutes}分`;

    subjectRows+=`
      <div class="reflection-subject-row">
        <div class="reflection-subject-heading">
          <strong>
            ${escapeHTML(s.icon||'📚')}
            ${escapeHTML(s.name)}
          </strong>
          <span>${timeLabel}</span>
        </div>
      </div>
    `;
  });

  // 詳細な勉強記録
  let table=`
    <table class="extended">
      <tr>
        <th>教科</th>
        ${Array.from({length:120},(_,i)=>
          `<th>${(i+1)%5===0?i+1:''}</th>`
        ).join('')}
        <th>合計</th>
      </tr>
  `;

  subjects.forEach(s=>{

    const seconds=totals[s.id]||0;
    const minutes=Math.floor(seconds/60);
    const blocks=Math.floor(seconds/900);

    table+=`
      <tr>
        <td><strong>${escapeHTML(s.name)}</strong></td>
        ${Array.from({length:120},(_,i)=>`
          <td>
            <div class="fill"
              style="background:${i+1<=blocks
                ?escapeHTML(s.color||'#e99dbd')
                :'transparent'}">
            </div>
          </td>
        `).join('')}
        <td><strong>${minutes}分</strong></td>
      </tr>
    `;
  });

  table+='</table>';

  // 選択中の教科を維持
  if(!subjects.some(s=>s.id===reflectionSelectedSubjectId)){
    reflectionSelectedSubjectId=subjects[0]?.id||'';
  }

  // 教科選択ボタン
  const subjectButtons=subjects.map(s=>{

    const seconds=totals[s.id]||0;
    const minutes=Math.floor(seconds/60);
    const hours=Math.floor(minutes/60);
    const remain=minutes%60;

    const timeLabel=hours
      ?`${hours}時間${remain}分`
      :`${minutes}分`;

    const selected=s.id===reflectionSelectedSubjectId;

    return `
      <button
        type="button"
        class="reflection-subject-button ${selected?'active':''}"
        data-subject-id="${escapeHTML(s.id)}"
        aria-pressed="${selected}">

        <span class="reflection-subject-button-name">
          ${escapeHTML(s.icon||'📚')}
          ${escapeHTML(s.name)}
        </span>

        <span class="reflection-subject-button-time">
          ${timeLabel}
        </span>

      </button>
    `;
  }).join('');

  root.innerHTML=`

    <div class="reflection-workspace">

      <!-- 左側：教科選択 -->
      <section class="reflection-subject-picker">

        <div class="reflection-panel-heading">
          <h3>📚 教科を選択</h3>
          <span>${subjects.length}教科</span>
        </div>

        <div class="reflection-subject-grid">
          ${subjectButtons||
            '<p class="small">対象教科がありません。</p>'}
        </div>

      </section>

      <!-- 右側：選択した教科の振り返り -->
      <section
        class="reflection-editor"
        id="reflectionSubjectEditor">
      </section>

    </div>

    <!-- 勉強時間の詳細 -->
    <details class="reflection-record-details">
      <summary>📊 教科別の勉強時間</summary>
      <div class="reflection-subject-list">
        ${subjectRows||
          '<p class="small">対象教科がありません。</p>'}
      </div>
    </details>

    <details class="reflection-record-details">
      <summary>📋 詳しい勉強記録を表示</summary>
      <p class="small">
        15分単位で勉強時間を表示しています。
        横にスクロールして確認できます。
      </p>
      <div class="ext-scroll">${table}</div>
    </details>

    <div class="reflection-delete-area">
      <button class="danger"
        onclick="deleteTestPeriod('${escapeHTML(t.id)}')">
        このテスト日程を削除
      </button>
    </div>
  `;

  // 教科の切り替え
  root.querySelectorAll('.reflection-subject-button')
    .forEach(button=>{

      button.addEventListener('click',()=>{

        reflectionSelectedSubjectId=
          button.dataset.subjectId;

        renderReflectionDetail(id);
      });
    });

  renderReflectionSubjectEditor(t,subjects,totals);
}


/* 選択中の教科の振り返り入力欄 */
function renderReflectionSubjectEditor(t,subjects,totals){

  const root=document.getElementById('reflectionSubjectEditor');
  if(!root)return;

  const s=subjects.find(
    subject=>subject.id===reflectionSelectedSubjectId
  );

  if(!s){
    root.innerHTML=`
      <div class="reflection-editor-empty">
        <p>振り返る教科を選択してください。</p>
      </div>
    `;
    return;
  }

  const seconds=totals[s.id]||0;
  const minutes=Math.floor(seconds/60);
  const hours=Math.floor(minutes/60);
  const remain=minutes%60;

  const timeLabel=hours
    ?`${hours}時間${remain}分`
    :`${minutes}分`;

  const reflectionText=escapeHTML(
    t.reflections?.[s.id]||''
  );

  root.innerHTML=`
    <div class="reflection-editor-heading">

      <div>
        <h3>
          ${escapeHTML(s.icon||'📚')}
          ${escapeHTML(s.name)}
        </h3>
        <span>勉強時間：${timeLabel}</span>
      </div>

      <span class="reflection-editor-mark">✏️</span>

    </div>

    <label
      class="reflection-input-label"
      for="reflection-${escapeHTML(s.id)}">
      この教科の振り返り
    </label>

    <textarea
      id="reflection-${escapeHTML(s.id)}"
      data-ref="${escapeHTML(s.id)}"
      placeholder="できたこと・苦手だったこと・次に活かすことを入力しましょう。"
    >${reflectionText}</textarea>

    <p class="reflection-editor-note">
      入力後、別の教科に切り替えると保存されます。
    </p>
  `;

  const textarea=root.querySelector('textarea[data-ref]');

  textarea.addEventListener('change',function(){

    saveReflection(
      t.id,
      this.dataset.ref,
      this.value
    );
  });
}

function deleteTestPeriod(id){

  const t=db.testPeriods.find(x=>x.id===id);
  if(!t)return;

  if(!confirm(
    `「${t.name}」を削除しますか？\n`+
    'このテストの攻略タスクと振り返りも関連付けが解除されます。'
  )){
    return;
  }

  const previousDb=cloneDb();

  db.testPeriods=db.testPeriods.filter(x=>x.id!==id);

  delete db.periodTasks[id];

  if(db.activeRecordTestId===id){
    db.activeRecordTestId=db.testPeriods[0]?.id||'';
  }

  if(!saveDbMutation(previousDb)){
    renderReflectionList();
    renderRecordTestSelect();
    return;
  }

  renderRecordTestSelect();
  renderSubjectButtons();
  renderCalendar();
  renderReflectionList();

  renderHomeStats();
  renderTimeGrid();
  updateChart();
  renderStrategy();

  updateCountdown();

  showToast('テスト日程を削除しました！');
}


/* 詳細表示から振り返り画面へ戻る */
function closeTestDetail(){
  showScreen('reflection');
}

function saveReflection(id,sid,v){

  // 対象のテストを取得
  const t=db.testPeriods.find(x=>x.id===id);

  if(!t)return;

  // 変更前のデータを保存
  const previousDb=cloneDb();

  // 振り返りデータを準備
  t.reflections??={};

  // 入力内容を反映
  t.reflections[sid]=v;

  // 保存を実行
  if(!saveDbMutation(previousDb)){

    renderReflectionDetail(id);
    return;
  }

  // 保存成功時のみ通知
  showToast('振り返りを保存しました！');
}