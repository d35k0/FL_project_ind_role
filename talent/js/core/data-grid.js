const DataGrid = (() => {
  const states = new Map();
  const collator = new Intl.Collator('ru',{numeric:true});
  let menuNumber=0;
  function actionsMenu(cell) {
    const menu=document.createElement('div'), trigger=document.createElement('button');
    menu.id=`actions-${++menuNumber}`;
    menu.popover='auto';
    menu.className='row-menu';
    trigger.type='button';
    trigger.textContent='⋯';
    trigger.setAttribute('aria-label','Действия с курсом');
    trigger.setAttribute('popovertarget',menu.id);
    menu.append(...cell.childNodes);
    cell.replaceChildren(trigger,menu);
    menu.addEventListener('toggle',()=>{
      if (!menu.matches(':popover-open')) return;
      const rect=trigger.getBoundingClientRect();
      menu.style.left=`${Math.max(4,rect.right-menu.offsetWidth)}px`;
      menu.style.top=`${Math.max(4,Math.min(innerHeight-menu.offsetHeight-4,rect.bottom))}px`;
    });
    menu.addEventListener('click',()=>menu.hidePopover());
  }
  function mount(table,key,sectionQuery='') {
    if (table.dataset.grid || !table.tBodies[0]) return;
    table.dataset.grid = 'true';
    const body = table.tBodies[0], headers = [...table.tHead.rows[0].cells];
    const rows = [...body.rows].filter(row => row.cells.length === headers.length);
    if (!rows.length) return;
    const names = headers.map(cell => cell.textContent.trim());
    const config = states.get(key) || {column:-1, direction:1, page:0, hidden:new Set(), query:''};
    states.set(key,config);
    const selected = new Set(), values = new Map(rows.map(row => [row,[...row.cells].map(cell => cell.textContent.trim())]));
    const frame = document.createElement('div');
    frame.className='grid-scroll';
    table.before(frame); frame.append(table);
    const bar = document.createElement('div');
    bar.className='grid-tools';
    bar.innerHTML=`<details><summary aria-label="Настроить реестр">⋯</summary><div class="grid-menu">
      <label>Фильтр строк<input type="search" value="${esc(config.query)}"></label>
      ${names.map((name,i)=>`<label><input type="checkbox" data-column="${i}" ${config.hidden.has(i)?'':'checked'}>${esc(name)}</label>`).join('')}
      <button type="button" data-export>Экспорт выборки</button></div></details><span data-count></span>
      <button type="button" data-prev aria-label="Предыдущая страница">←</button><button type="button" data-next aria-label="Следующая страница">→</button>`;
    frame.before(bar);
    const check = document.createElement('th');
    check.innerHTML='<input type="checkbox" aria-label="Выбрать страницу">';
    table.tHead.rows[0].prepend(check);
    headers.forEach((cell,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=names[i];
      b.onclick=()=>{config.direction=config.column===i?-config.direction:1;config.column=i;config.page=0;update()};
      cell.replaceChildren(b);
    });
    for (const row of rows) {
      const cell=document.createElement('td'), box=document.createElement('input');
      box.type='checkbox';box.setAttribute('aria-label','Выбрать строку');cell.append(box);row.prepend(cell);
      cell.onclick=e=>e.stopPropagation();
      box.onchange=()=>{box.checked?selected.add(row):selected.delete(row);update()};
      const action=row.querySelector('button:not(:disabled),a[href]');
      const catalogActions=row.querySelector('.cb-catalog td.s1-actions');
      if(catalogActions) actionsMenu(catalogActions);
      if(action && !row.onclick)row.onclick=e=>{if(!e.target.closest('button,a,input,label,select,details,summary'))action.click()};
    }
    let filtered=[], visible=[];
    function update() {
      const query=config.query.toLocaleLowerCase('ru');
      const section=sectionQuery.trim().toLocaleLowerCase('ru');
      filtered=rows.filter(row=>{
        const text=values.get(row).join(' ').toLocaleLowerCase('ru');
        return text.includes(section)&&text.includes(query);
      });
      if(config.column>=0)filtered.sort((a,b)=>config.direction*collator.compare(values.get(a)[config.column],values.get(b)[config.column]));
      config.page=Math.min(config.page,Math.max(0,Math.ceil(filtered.length/20)-1));
      visible=filtered.slice(config.page*20,config.page*20+20);
      body.replaceChildren(...visible);
      for(const row of visible){row.cells[0].firstChild.checked=selected.has(row);headers.forEach((_,i)=>row.cells[i+1].hidden=config.hidden.has(i))}
      headers.forEach((cell,i)=>{cell.hidden=config.hidden.has(i);cell.setAttribute('aria-sort',i===config.column?(config.direction===1?'ascending':'descending'):'none')});
      check.firstChild.checked=visible.length>0&&visible.every(r=>selected.has(r));
      bar.querySelector('[data-count]').textContent=filtered.length?`${1+config.page*20}–${config.page*20+visible.length} из ${filtered.length}`:'Нет совпадений';
      bar.querySelector('[data-export]').textContent=selected.size?`Экспорт выбранных (${filtered.filter(r=>selected.has(r)).length})`:'Экспорт выборки';
      bar.querySelector('[data-prev]').hidden=config.page===0;
      bar.querySelector('[data-next]').hidden=(config.page+1)*20>=filtered.length;
    }
    check.firstChild.onchange=e=>{for(const r of visible)e.target.checked?selected.add(r):selected.delete(r);update()};
    bar.querySelector('input[type=search]').oninput=e=>{config.query=e.target.value;config.page=0;update()};
    bar.onchange=e=>{if(!e.target.hasAttribute('data-column'))return;const i=Number(e.target.dataset.column);e.target.checked?config.hidden.delete(i):config.hidden.add(i);update()};
    bar.querySelector('[data-prev]').onclick=()=>{config.page--;update()};
    bar.querySelector('[data-next]').onclick=()=>{config.page++;update()};
    bar.querySelector('[data-export]').onclick=()=>{
      const lines=[names,...filtered.filter(r=>!selected.size||selected.has(r)).map(r=>values.get(r))];
      const csv=lines.map(cells=>cells.filter((_,i)=>!config.hidden.has(i)).map(v=>'"'+v.replace(/^\s*[=+@\-\t\r]/,match=>"'"+match).replaceAll('"','""')+'"').join(';')).join('\r\n');
      const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;a.download='Реестр.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    update();
  }
  return {mount};
})();
