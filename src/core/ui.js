import { esc } from './dashField.js';

export const C = {
    card: 'rounded-lg bg-[#000000]/20 px-[12px] py-[10px]',
    inner: 'rounded-lg bg-[#000000]/25 px-[12px] py-[10px]',
    title: 'text-[13px] font-semibold leading-tight text-[#ffffff]',
    desc: 'mt-[2px] text-xs leading-snug text-[#b5bac1]',
    btn: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-0 inline-flex h-8 flex-shrink-0 items-center justify-center gap-[6px] rounded-lg border-0 px-[10px] text-[12px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 bg-[#3a3d43] text-[#ffffff] hover:bg-[#44474e] disabled:hover:bg-[#3a3d43]',
    btnPrimary: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-0 inline-flex h-8 flex-shrink-0 items-center justify-center gap-[6px] rounded-lg border-0 px-[10px] text-[12px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.96] bg-[#f45142] text-[#ffffff] hover:bg-[#e03d35]',
    select: 'm-[0px] block h-[38px] w-full min-w-0 rounded-lg !border !border-solid !border-[#00000000] bg-[#1e1f22] px-[10px] text-[13px] text-[#ffffff] focus:!border-[#ffffff]/25 focus:outline-none',
    rm: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-[0px] flex h-[38px] w-[28px] flex-shrink-0 items-center justify-center rounded-md border-0 bg-[#00000000] text-[11px] text-[#949ba4] transition-colors hover:bg-[#ed4245]/15 hover:text-[#ff8a8c]',
    note: 'mt-[6px] text-xs font-normal leading-snug text-[#949ba4]',
    rm28: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-[0px] flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-md border-0 bg-[#00000000] text-[11px] text-[#949ba4] transition-colors hover:bg-[#ed4245]/15 hover:text-[#ff8a8c]',
    warn: 'text-[11px] font-semibold leading-snug text-[#f5c95c]',
    area: 'm-[0px] block w-full min-w-0 rounded-lg !border !border-solid bg-[#1e1f22] p-[10px] text-[12px] text-[#ffffff] shadow-none focus:outline-none !border-[#00000000] focus:!border-[#ffffff]/25',
    danger: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-0 inline-flex h-8 flex-shrink-0 items-center justify-center gap-[6px] rounded-lg border-0 px-[10px] text-[12px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.96] bg-[#ed4245] text-[#ffffff] hover:bg-[#c03537]',
    toggle: 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 relative m-[0px] inline-flex h-[22px] w-[40px] flex-shrink-0 cursor-pointer items-center rounded-full border-0 p-[0px] transition-colors duration-200',
  };

export const ICON_FILTER = '<svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="filter" class="svg-inline--fa fa-filter fa-w-16 fa-fw flex-shrink-0 text-[13px] text-[#b5bac1]" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" style="width:1.25em;height:1em;overflow:visible"><path fill="currentColor" d="M487.976 0H24.028C2.71 0-8.047 25.866 7.058 40.971L192 225.941V432c0 7.831 3.821 15.17 10.237 19.662l80 55.98C298.02 518.69 320 507.493 320 487.98V225.941l184.947-184.97C520.021 25.896 509.338 0 487.976 0z"></path></svg>';

export const ICON_TRASH = '<svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="trash" class="svg-inline--fa fa-trash" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" style="width:0.875em;height:1em;overflow:visible"><path fill="currentColor" d="M432 32H312l-9.4-18.7A24 24 0 0 0 281.1 0H166.8a23.72 23.72 0 0 0-21.4 13.3L136 32H16A16 16 0 0 0 0 48v32a16 16 0 0 0 16 16h416a16 16 0 0 0 16-16V48a16 16 0 0 0-16-16zM53.2 467a48 48 0 0 0 47.9 45h245.8a48 48 0 0 0 47.9-45L416 128H32z"></path></svg>';

export const ICON_PLUS = '<svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="plus" class="svg-inline--fa fa-plus text-[11px]" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" style="width:0.875em;height:1em;overflow:visible"><path fill="currentColor" d="M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';

export function toggleHtml(on, label) {
    return `<button type="button" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" data-act="toggle" class="${C.toggle}" style="background-color:${on ? '#23a55a' : '#4e5058'}">` +
      `<span class="inline-block h-[14px] w-[14px] rounded-full bg-[#ffffff] transition-transform duration-200 ease-out" style="transform:translateX(${on ? 22 : 4}px)"></span></button>`;
  }
