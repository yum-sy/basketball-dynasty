import "./select-picker.css";
import {getLanguage} from "./i18n.js";

// Keep the form control as the single source of truth. Engines with a
// customizable select need only CSS; other engines open this themed dialog.
if(!CSS.supports("appearance","base-select") || !CSS.supports("selector(::picker(select))")){
  const supported=el=>el instanceof HTMLSelectElement && !el.disabled && !el.multiple && el.size<=1;
  let picker=null;
  function open(select){
    if(picker || !select.options.length)return;
    select.focus({preventScroll:true});
    const ko=getLanguage()==="ko";
    const label=select.labels?.[0]?.cloneNode(true);
    label?.querySelectorAll("select").forEach(el=>el.remove());
    const title=select.getAttribute("aria-label") || label?.textContent.trim() || (ko?"선택":"Choose");
    const dialog=document.createElement("dialog");
    dialog.className="choicePicker";
    dialog.setAttribute("aria-labelledby","choicePickerTitle");
    const heading=document.createElement("div");
    heading.className="choicePickerHead";
    const h=document.createElement("h2");
    h.id="choicePickerTitle";h.textContent=title;
    const close=document.createElement("button");
    close.type="button";close.textContent="✕";close.setAttribute("aria-label",ko?"닫기":"Close");
    heading.append(h,close);
    const list=document.createElement("div");
    list.className="choicePickerList";
    list.setAttribute("role","listbox");
    list.setAttribute("aria-labelledby",h.id);
    const buttons=[];
    const owner=select.closest("dialog");
    const observer=new MutationObserver(()=>{
      if(!select.isConnected || (owner && !owner.open))finish();
    });
    function addOption(option,parent){
      if(option.hidden)return;
      const button=document.createElement("button");
      button.type="button";
      button.setAttribute("role","option");
      button.setAttribute("aria-selected",String(option.selected));
      button.disabled=option.disabled || !!option.closest("optgroup:disabled");
      button.tabIndex=-1;
      button.textContent=option.label;
      button.addEventListener("click",()=>finish(option));
      parent.append(button);
      if(!button.disabled)buttons.push(button);
    }
    for(const item of select.children){
      if(item instanceof HTMLOptionElement)addOption(item,list);
      if(!(item instanceof HTMLOptGroupElement) || item.hidden)continue;
      const group=document.createElement("div");
      group.setAttribute("role","group");group.setAttribute("aria-label",item.label);
      const name=document.createElement("strong");
      name.textContent=item.label;name.setAttribute("aria-hidden","true");
      group.append(name);
      for(const option of item.children)if(option instanceof HTMLOptionElement)addOption(option,group);
      list.append(group);
    }
    function finish(option){
      const changed=option?.isConnected && select.isConnected && select.selectedIndex!==option.index;
      observer.disconnect();
      dialog.close();dialog.remove();picker=null;
      if(!select.isConnected || (owner && !owner.open))return;
      select.focus({preventScroll:true});
      if(changed){
        select.selectedIndex=option.index;
        select.dispatchEvent(new Event("input",{bubbles:true}));
        select.dispatchEvent(new Event("change",{bubbles:true}));
      }else{
        select.dispatchEvent(new Event("pickerdismiss",{bubbles:true}));
      }
    }
    close.addEventListener("click",()=>finish());
    dialog.addEventListener("cancel",e=>{e.preventDefault();finish();});
    dialog.addEventListener("click",e=>{if(e.target===dialog)finish();});
    dialog.append(heading,list);
    document.body.append(dialog);
    picker=dialog;
    dialog.showModal();
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
    let index=Math.max(0,buttons.findIndex(button=>button.getAttribute("aria-selected")==="true"));
    function focusOption(next){
      if(!buttons.length)return;
      buttons[index].tabIndex=-1;
      index=next;buttons[index].tabIndex=0;buttons[index].focus();
    }
    focusOption(index);
    let typed="",lastKey=0;
    list.addEventListener("keydown",e=>{
      if(!buttons.length)return;
      const last=buttons.length-1;
      const target={Home:0,End:last,ArrowDown:Math.min(last,index+1),ArrowUp:Math.max(0,index-1)}[e.key];
      if(target!==undefined){e.preventDefault();focusOption(target);return;}
      if(e.key.length!==1 || e.key===" " || e.metaKey || e.altKey || e.ctrlKey)return;
      typed=(e.timeStamp-lastKey>750?"":typed)+e.key.toLocaleLowerCase();
      lastKey=e.timeStamp;
      const found=buttons.findIndex(button=>button.textContent.toLocaleLowerCase().startsWith(typed));
      if(found>=0){e.preventDefault();focusOption(found);}
    });
  }
  document.addEventListener("mousedown",e=>{if(e.button===0 && supported(e.target))e.preventDefault();},true);
  document.addEventListener("click",e=>{
    if(supported(e.target)){e.preventDefault();open(e.target);}
  },true);
  document.addEventListener("keydown",e=>{
    if(supported(e.target) && ["Enter"," ","ArrowDown","ArrowUp","F4"].includes(e.key)){
      e.preventDefault();open(e.target);
    }
  });
}
