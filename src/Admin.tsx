import {TelescopeCloudIcon} from './TelescopeCloudIcon';
import {visitEndDate} from './visitLifecycle';
import type {ChatAttachment} from './types';
import {unreadAdminChats,queueAdminChats} from './adminChatInbox';
import {RecentChanges} from './RecentChanges';
import {AdminPushSettings} from './AdminPushSettings';
import {MessageCircle} from 'lucide-react';
import {AdminChatDialog} from './AdminChatDialog';
import {ArrivalDocuments} from './ArrivalDocuments';
import {GroupNameText} from './GroupNameText';
import {AdminCountDialog} from './AdminCountDialog';
import {AdminRouteEditor} from './AdminRouteEditor';
import {normalizeProgramType} from './programTypes';
import {SelectedCloudIcon,JourneyToSpaceIcon} from './CloudMascot';
import {useAdminRoadDistances} from './useAdminRoadDistances';
import {GroupNameKindField} from './GroupNameKindField';
import type {GroupNameKind} from './groupName';
import type {AdminNotice} from './adminNotificationModel';
import {GroupBasicFields} from './GroupBasicFields';
import {ArchiveCalendar} from './ArchiveCalendar';
import {archivedVisits,isPastAdmission} from './archiveCalendarModel';
import {FittedGroupName} from './FittedGroupName';
import type {VisitDuration} from './VisitScheduleFields';
import type {ProgramType} from './programTypes';
import {BusCloudIcon,CloudMascot,KoreaMapCloudIcon,ThinkingNoteCloudIcon} from './CloudMascot';
import {ParticipantEditor} from './ParticipantEditor';
import {normalizeCounts} from './participantCounts';
import type {ParticipantCount} from './types';
import {JourneyStatus} from './JourneyStatus';
import {sortGroupsByArrivalProgress} from './adminArrivalOrder';
import {formatGroupName,formatSchoolGroupName} from './groupName';

import {SchoolArrivalForm} from './SchoolArrivalForm';
import {AdminGroupSummary} from './AdminGroupSummary';

import {OriginSettings} from './OriginSettings';
import type {OriginMode} from './OriginSettings';

import {routeIdentity} from './arrivalEstimate';
import {BaselineTimes} from './BaselineTimes';
import {GroupDetailsDialog} from './GroupDetailsDialog';
import type {GroupDetails} from './workspace';
import {AdminLocationPicker} from './AdminLocationPicker';
import type {PublicPlace} from './places';
import {CheckpointEditor} from './CheckpointEditor';
import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {LayoutDashboard,Route,PencilLine,CalendarDays,Trash2,RefreshCw,Plus,GripVertical,ArrowUp,ArrowDown,ArrowRight,ArrowLeft,MapPin,X,Check} from 'lucide-react';
import type {DemoGroup,Registration} from './workspace';
import {today,isPastJourney} from './workspace';
import {routeService} from './services';
export function Admin({onCompleteAdmission,onCancelMessage,onSendMessage,onArrivalLunchChange,documentToken,onAdminCheckpointCheck,onEditCounts,chatSaveFailed=false,selectionPending=false,onSetPlannedArrival,onNotificationHandled,notificationTarget,onReplyMessage,onAcknowledgeMessage,adminSettings,renderSharing,onSaveBaseline,groups,activeId,referenceDate,onDateChange,onEditDetails,onCopy,onSelect,onOpenGuide,onCreate,onDelete,onSetPlace,onRouteChange,onRenameCheckpoint}:{onCompleteAdmission:(id:string)=>void;onCancelMessage:(groupId:string,id:string)=>Promise<void>;onSendMessage:(id:string,text:string,attachment?:ChatAttachment)=>void;onArrivalLunchChange:(id:string,included:boolean)=>void;documentToken?:string;onAdminCheckpointCheck?:(groupId:string,pointId:string,time?:string)=>void;onEditCounts:(id:string,counts:ParticipantCount)=>void;chatSaveFailed?:boolean;selectionPending?:boolean;onSetPlannedArrival:(id:string,time:string)=>void;onNotificationHandled?:()=>void;notificationTarget?:AdminNotice&{sequence:number};onReplyMessage:(groupId:string,messageId:string,text:string)=>void;onAcknowledgeMessage:(groupId:string,messageId:string)=>void;adminSettings?:ReactNode;renderSharing?:(group:DemoGroup)=>ReactNode;onSaveBaseline:(id:string,values:Record<string,string>)=>void;groups:DemoGroup[];activeId:string;onEditDetails:(id:string,input:GroupDetails)=>void;onCopy:(id:string,input:GroupDetails&{travelDate:string})=>void;referenceDate:string;onDateChange:(id:string,date:string)=>void;onSetPlace:(groupId:string,pointId:string,place:PublicPlace)=>void;onDelete:(id:string)=>void;onSelect:(id:string)=>void;onOpenGuide:(id:string)=>void;onCreate:(input:Registration)=>void;onRouteChange:(id:string,points:{id:string;name:string}[])=>void;onRenameCheckpoint:(id:string,point:string,name:string)=>void}){
 const [routeOpenId,setRouteOpenId]=useState<string|null>(null);
 const registrationIds=useRef<Set<string>|null>(null);
 useEffect(()=>{if(!registrationIds.current)return;const created=groups.find(g=>!registrationIds.current!.has(g.id));if(created){setRouteOpenId(created.id);registrationIds.current=null}},[groups]);
 useEffect(()=>{setRouteOpenId(id=>id===activeId?id:null)},[activeId]);
 const [chatGroupId,setChatGroupId]=useState<string|null>(null);
 const seenChatMessages=useRef<Set<string>|null>(null),chatQueue=useRef<string[]>([]);
 useEffect(()=>{
  if(!seenChatMessages.current)seenChatMessages.current=new Set();
  chatQueue.current=queueAdminChats(groups,seenChatMessages.current,chatQueue.current,chatGroupId);
  if(!chatGroupId&&chatQueue.current.length)setChatGroupId(chatQueue.current.shift()!);
 },[groups,referenceDate,chatGroupId]);
 const unreadChats=unreadAdminChats(groups);
 const totalUnread=unreadChats.reduce((sum,row)=>sum+row.count,0);
 const chatGroup=groups.find(g=>g.id===chatGroupId);
 const [countGroupId,setCountGroupId]=useState<string|null>(null);const countGroup=groups.find(g=>g.id===countGroupId);
 const [expandedId,setExpandedId]=useState<string|null>(activeId);
 const groupScrollTarget=useRef<string|null>(null);
 const [detailsMode,setDetailsMode]=useState<{id:string;copy:boolean}|null>(null);const detailsGroup=groups.find(g=>g.id===detailsMode?.id);
 const [archive,setArchive]=useState(false);
 const [archiveMonth,setArchiveMonth]=useState(referenceDate.slice(0,7));
 const [archiveDate,setArchiveDate]=useState<string|null>(null);

 const [,refreshVisitClock]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>refreshVisitClock(v=>v+1),30000);return()=>clearInterval(timer)},[]);
 // Keep registered groups visible for competition review; archive remains available.
 const currentGroups=groups;
 const roadDistances=useAdminRoadDistances(currentGroups,!archive);
 const visible=archive?archivedVisits(groups,referenceDate,archiveMonth,archiveDate):sortGroupsByArrivalProgress(currentGroups,roadDistances.distances);
 const showDate=(date:string)=>{setArchive(date<referenceDate);if(date<referenceDate){setArchiveMonth(date.slice(0,7));setArchiveDate(date)}};
 // Initial entry follows the visual tab order, rather than a persisted retired group.
 const initialGroupSelected=useRef(false);
 const firstEntryGroup=visible.find(g=>!g.state.admissionCompletedAt&&!isPastAdmission(g,referenceDate))
  ?? [...visible].sort((a,b)=>b.travelDate.localeCompare(a.travelDate))[0];
 useEffect(()=>{
  if(initialGroupSelected.current)return;
  if(notificationTarget||archive){initialGroupSelected.current=true;return;}
  if(!firstEntryGroup)return;
  initialGroupSelected.current=true;
  setExpandedId(firstEntryGroup.id);
  if(activeId!==firstEntryGroup.id)onSelect(firstEntryGroup.id);
 },[firstEntryGroup?.id,activeId,archive,notificationTarget,onSelect]);
 const archiveOrigin=useRef<{id:string}|null>(null);
 const closeArchive=()=>{const origin=archiveOrigin.current;groupScrollTarget.current=null;setArchive(false);setArchiveDate(null);if(origin&&currentGroups.some(g=>g.id===origin.id)){onSelect(origin.id);setExpandedId(origin.id)}else setExpandedId(currentGroups[0]?.id??null);requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelector<HTMLElement>('.admin-heading')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}))};
 const openArchive=()=>{archiveOrigin.current={id:activeId};const latest=groups.filter(g=>isPastAdmission(g,referenceDate)).map(g=>g.travelDate).sort().at(-1);setArchiveMonth((latest??referenceDate).slice(0,7));setArchiveDate(null);setArchive(true);setExpandedId(null);requestAnimationFrame(()=>document.getElementById('admin-group-list')?.scrollIntoView({behavior:'smooth',block:'start'}))};
const dateDialog=useRef<HTMLDialogElement>(null);const [newDate,setNewDate]=useState('');const [dateError,setDateError]=useState('');
 const [locating,setLocating]=useState<{groupId:string;pointId:string}|null>(null);const locationGroup=groups.find(g=>g.id===locating?.groupId);const locationPoint=locationGroup&&routeService.points(locationGroup.state).find(p=>p.id===locating?.pointId);const deleteDialog=useRef<HTMLDialogElement>(null);const [deleteError,setDeleteError]=useState('');const dialog=useRef<HTMLDialogElement>(null);const [formKey,setFormKey]=useState(0);const selected=visible.find(g=>g.id===activeId)||visible[0];
 useEffect(()=>{setExpandedId(selected?.id??null)},[selected?.id]);
 useEffect(()=>{
  if(!notificationTarget)return;
  const target=groups.find(g=>g.id===notificationTarget.groupId);if(!target)return;
  if(notificationTarget.kind==='message'){chatQueue.current=chatQueue.current.filter(id=>id!==target.id);setChatGroupId(target.id);onNotificationHandled?.();return;}
  groupScrollTarget.current=null;
  const past=isPastJourney(target,referenceDate);setArchive(past);
  if(past){setArchiveMonth(target.travelDate.slice(0,7));setArchiveDate(target.travelDate)}
  setExpandedId(target.id);
  let frame=0,attempts=0;
  const reveal=()=>{
   const panel=document.getElementById('school-panel-'+target.id);
   const selector=notificationTarget.kind==='message'?'.admin-center-messages':notificationTarget.kind==='arrival'?'.planned-arrival-card':notificationTarget.kind==='movement'?'.school-visit-heading':notificationTarget.kind==='confirmation'?'.visit-count-integrated':'.admin-recent-changes';
   const section=panel?.querySelector<HTMLElement>(selector);
   if(!section||!section.getClientRects().length){if(++attempts<120)frame=requestAnimationFrame(reveal);return}
   const tabs=document.querySelector<HTMLElement>('.group-quick-tabs');
   const inset=(tabs?.getBoundingClientRect().height??0)+28;
   window.scrollTo({top:Math.max(0,window.scrollY+section.getBoundingClientRect().top-inset),behavior:'instant'});
   document.querySelectorAll('.notification-target-highlight').forEach(el=>el.classList.remove('notification-target-highlight'));
   section.classList.add('notification-target-highlight');section.setAttribute('tabindex','-1');section.focus({preventScroll:true});
   onNotificationHandled?.();
  };
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(reveal)});
  return()=>cancelAnimationFrame(frame);
 },[notificationTarget]);
 useEffect(()=>{
  if(selectionPending||!selected||groupScrollTarget.current!==selected.id||expandedId!==selected.id)return;
  const frame=requestAnimationFrame(()=>{
   const heading=document.querySelector<HTMLElement>('.school-selector-heading');
   if(!heading)return;
   groupScrollTarget.current=null;
   window.scrollTo({top:Math.max(0,window.scrollY+heading.getBoundingClientRect().top-12),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  return()=>cancelAnimationFrame(frame);
 },[selected?.id,expandedId,selectionPending]);
 const selectGroup=(id:string)=>{groupScrollTarget.current=id;setExpandedId(id);onSelect(id)};
 const pick=(id:string)=>{setExpandedId(current=>current===id?null:id);onSelect(id)};
 return <main className="admin-page"><div className="admin-dashboard-launch"><button type="button" className="secondary admin-dashboard-open" onClick={()=>{const url=new URL(location.href);url.searchParams.set('tv','1');window.open(url.href,'_blank')}}>대시보드 열기</button></div><header className="admin-heading" tabIndex={-1}><div><span className="eyebrow">ON:WAY · 센터 담당자</span><h1><span className="admin-title-icon"><BusCloudIcon/></span>단체 이동 현황</h1></div><div className="admin-header-actions"><button type="button" className="admin-chat-inbox-toggle" aria-haspopup="dialog" disabled={!unreadChats.length&&!selected} onClick={()=>{const group=unreadChats[0]?.group??selected;if(group){chatQueue.current=chatQueue.current.filter(id=>id!==group.id);setChatGroupId(group.id)}}}><MessageCircle size={20} aria-hidden="true"/>안 읽은 채팅<span className="school-chat-unread" aria-label={'전체 미확인 '+totalUnread+'건'}>{totalUnread}</span></button><button className="primary admin-add" onClick={()=>{setFormKey(v=>v+1);dialog.current?.showModal()}}><Plus size={20}/>단체 등록</button><button type="button" className="admin-refresh" aria-label="새로고침" onClick={()=>window.location.reload()} title="새로고침"><RefreshCw size={22} aria-hidden="true"/></button></div><div className="admin-heading-footer"><p>단체를 등록하고, 인솔교사가 남긴 기록을 확인해요.</p><AdminPushSettings token={documentToken}/></div></header><section id="admin-group-list" className="school-selector" aria-label="등록 학교·단체 선택">
{archive&&<div className="archive-navigation"><button type="button" className="secondary archive-return" onClick={closeArchive}><ArrowLeft size={16} aria-hidden="true"/>현재 단체로 돌아가기</button></div>}
 {archive&&<ArchiveCalendar groups={groups} referenceDate={referenceDate} month={archiveMonth} selectedDate={archiveDate} onMonthChange={month=>{setArchiveMonth(month);setArchiveDate(null);setExpandedId(null)}} onDateSelect={date=>{setArchiveDate(date);setExpandedId(null)}}/>}
 <div className="school-selector-heading">{selected&&!archive&&<div className="selected-visit-date"><span>선택 단체 입소일</span><time dateTime={selected.travelDate}>{selected.travelDate.replaceAll('-','.')+'. ('+new Intl.DateTimeFormat('ko-KR',{weekday:'short',timeZone:'UTC'}).format(new Date(selected.travelDate+'T00:00:00Z'))+')'}</time></div>}{archive&&<h2 className="archive-date-results">{archiveDate?archiveDate.replaceAll('-','. '):Number(archiveMonth.slice(5))+'월 전체'} · {visible.length}개 단체</h2>}{selected&&<div className="selected-group-actions"><div className="group-top-actions" role="group" aria-label="선택 학교·단체 관리">{archive?<button className="secondary" onClick={()=>setDetailsMode({id:selected.id,copy:true})}>복사해서 새 일정 등록</button>:<button className="secondary" onClick={()=>setDetailsMode({id:selected.id,copy:false})}><PencilLine size={16} aria-hidden="true"/>단체 정보 수정</button>}<button type="button" className="group-delete-button" onClick={()=>{setDeleteError('');deleteDialog.current?.showModal()}}><Trash2 size={17}/>단체 삭제</button></div></div>}</div>
 {!archive&&visible.length>0&&<p className="fine arrival-sort-note">입소 예정 단체는 오른쪽 하늘색으로 표시 · 센터 도착 순 · 마지막 확인 지점부터 센터까지 카카오 길찾기 도로 거리 순 · 거리 미확인 단체는 뒤에 표시{roadDistances.loading?" · 거리 조회 중":""}{roadDistances.failed>0&&<> · 조회 실패 {roadDistances.failed}건 <button type="button" onClick={roadDistances.retry}>다시 조회</button></>}</p>}<div hidden={!visible.length} className="group-quick-tabs" role="tablist" aria-label="학교·단체 바로 선택">{[visible.filter(g=>archive||(!g.state.admissionCompletedAt&&!isPastAdmission(g,referenceDate))),visible.filter(g=>!archive&&(!!g.state.admissionCompletedAt||isPastAdmission(g,referenceDate))).sort((a,b)=>b.travelDate.localeCompare(a.travelDate))].map((tabGroups,sectionIndex)=><div className={sectionIndex===1?"admitted-group-stack":"active-group-tabs"} role="presentation" key={sectionIndex}>{tabGroups.map(g=><button type="button" role="tab" data-admitted={!archive&&(!!g.state.admissionCompletedAt||isPastAdmission(g,referenceDate))} data-upcoming={!archive&&g.travelDate>referenceDate} data-upcoming-start={!archive&&g.travelDate>referenceDate&&g.id===visible.find(item=>item.travelDate>referenceDate)?.id&&visible.some(item=>item.travelDate<=referenceDate)} data-program={normalizeProgramType(g.state.organization.programType)||""} id={'group-tab-'+g.id} key={g.id} aria-selected={selected?.id===g.id} aria-controls={'group-view-'+g.id} onClick={()=>selectGroup(g.id)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=visible.findIndex(x=>x.id===g.id);const next=e.key==='Home'?visible[0]:e.key==='End'?visible[visible.length-1]:visible[(index+(e.key==='ArrowRight'?1:-1)+visible.length)%visible.length];selectGroup(next.id);document.getElementById('group-tab-'+next.id)?.focus({preventScroll:true})}} tabIndex={selected?.id===g.id?0:-1}>{selected?.id===g.id&&<SelectedCloudIcon/>}<strong data-short-name={formatSchoolGroupName(g.state.organization.name,g.state.counts,g.state.waypoints.find(p=>p.kind==='start')?.place?.name,g.state.organization.originMode,g.state.organization.nameKind).replace(/\s/g,'').length<=7} title={g.state.organization.name}><GroupNameText name={formatSchoolGroupName(g.state.organization.name,g.state.counts,g.state.waypoints.find(p=>p.kind==='start')?.place?.name,g.state.organization.originMode,g.state.organization.nameKind)}/></strong>{!archive&&<>{g.travelDate>referenceDate&&<small className="upcoming-visit-label">{g.travelDate.slice(5).replace('-','.')}. 입소 예정</small>}{isPastJourney(g,referenceDate)?<span className="past-admission-status" data-status="departed"><JourneyToSpaceIcon/>{visitEndDate(g).slice(5).replace('-','/')} 퇴소 완료</span>:(!!g.state.admissionCompletedAt||isPastAdmission(g,referenceDate))?<span className="past-admission-status"><TelescopeCloudIcon/>{g.travelDate.slice(5).replace('-','/')} 입소 완료</span>:<JourneyStatus state={g.state} compact admissionDate={g.travelDate}/>}</>}</button>)}</div>)}</div>

 <div className="school-accordion-list">{visible.map(g=><section className="school-accordion" key={g.id} id={'group-view-'+g.id} role="tabpanel" aria-labelledby={'group-tab-'+g.id} hidden={selected?.id!==g.id}><h3 className="school-accordion-heading"><button type="button" className="school-accordion-toggle" aria-expanded={expandedId===g.id} aria-controls={'school-panel-'+g.id} onClick={()=>pick(g.id)}><span><span className="school-name-with-program"><span className="school-card-identity"><FittedGroupName name={formatSchoolGroupName(g.state.organization.name,g.state.counts,g.state.waypoints.find(p=>p.kind==='start')?.place?.name,g.state.organization.originMode,g.state.organization.nameKind)}/></span><span className="school-program-control school-program-badge" data-program={normalizeProgramType(g.state.organization.programType)} aria-label="사업 구분"><strong>{normalizeProgramType(g.state.organization.programType)||'미지정'}</strong></span><span className="school-duration-badge"><small>일정</small><strong>{g.state.organization.visitDuration||'미지정'}</strong></span></span></span></button><button type="button" className="school-header-chat" aria-haspopup="dialog" aria-label={g.state.organization.name+' 채팅, 미확인 '+(g.state.centerMessages??[]).filter(m=>m.sender!=='admin'&&!m.acknowledgedAt&&!m.cancelledAt).length+'건'} onClick={()=>setChatGroupId(g.id)}><MessageCircle size={20}/><span>채팅하기</span>{(g.state.centerMessages??[]).filter(m=>m.sender!=='admin'&&!m.acknowledgedAt&&!m.cancelledAt).length>0&&<span className="school-chat-unread">{(g.state.centerMessages??[]).filter(m=>m.sender!=='admin'&&!m.acknowledgedAt&&!m.cancelledAt).length}</span>}</button><button type="button" className="school-header-status" aria-label={expandedId===g.id?'단체 상세 접기':'단체 상세 펼치기'} aria-expanded={expandedId===g.id} aria-controls={'school-panel-'+g.id} onClick={()=>pick(g.id)}><span className="school-status-pair">{!archive&&<JourneyStatus state={g.state}/>}</span><span aria-hidden="true">{expandedId===g.id?'−':'＋'}</span></button></h3><div id={'school-panel-'+g.id} hidden={expandedId!==g.id}>{selected?.id===g.id&&<div className="school-accordion-content"> {selected&&<><AdminGroupSummary onCompleteAdmission={archive?undefined:()=>onCompleteAdmission(selected.id)} onSendMessage={archive?undefined:text=>onSendMessage(selected.id,text)} onReplyMessage={archive?undefined:(id,text)=>onReplyMessage(selected.id,id,text)} onAdminCheckpointCheck={archive||!onAdminCheckpointCheck?undefined:(pointId,time)=>onAdminCheckpointCheck(selected.id,pointId,time)} onEditCounts={archive?undefined:()=>setCountGroupId(selected.id)} onSetPlannedArrival={time=>onSetPlannedArrival(selected.id,time)} key={selected.id} group={selected} archived={archive} onAcknowledgeMessage={archive?undefined:id=>onAcknowledgeMessage(selected.id,id)}/></>}
 {selected&&<SchoolArrivalForm key={selected.id} group={selected} onSave={input=>onEditDetails(selected.id,input)}/>}{selected&&<RecentChanges state={selected.state}/>}{selected?<section className="admin-detail" id="group-detail" aria-label="선택 단체 상세"><div className="admin-detail-heading"><div><h2><button type="button" className="route-section-toggle" aria-expanded={routeOpenId===selected.id} aria-controls="route-settings-body" onClick={()=>setRouteOpenId(id=>id===selected.id?null:selected.id)}><KoreaMapCloudIcon/>이동 경로 설정</button></h2></div><div className="admin-header-actions"><button className="primary open-guide" onClick={()=>onOpenGuide(selected.id)}>인솔교사 화면 열기<ArrowRight size={18}/></button></div><button type="button" className="route-section-edge-toggle" aria-label={routeOpenId===selected.id?"이동 경로 설정 접기":"이동 경로 설정 펼치기"} aria-expanded={routeOpenId===selected.id} aria-controls="route-settings-body" onClick={()=>setRouteOpenId(id=>id===selected.id?null:selected.id)}><span aria-hidden="true">{routeOpenId===selected.id?"−":"+"}</span></button></div><div id="route-settings-body" hidden={routeOpenId!==selected.id}>{archive?<section className="archived-route"><h3>여정 지점·순서</h3><p className="archive-note">지난 여정은 조회만 할 수 있어요. 이동일을 오늘({referenceDate}) 또는 이후로 변경하면 지점·순서를 다시 편집할 수 있어요. 인솔교사 화면에서는 기존 이동 기록과 입소 안내를 볼 수 있어요.</p><ol>{routeService.points(selected.state).map(p=><li key={p.id}>{p.name}</li>)}</ol></section>:<AdminRouteEditor key={selected.id+JSON.stringify(selected.state.waypoints.find(p=>p.id==='start')?.place)+selected.state.organization.originMode} group={selected} onSaveOrigin={input=>onEditDetails(selected.id,input)} onLocate={pointId=>setLocating({groupId:selected.id,pointId})} onChange={points=>onRouteChange(selected.id,points)} onRename={(point,name)=>onRenameCheckpoint(selected.id,point,name)}/>}<BaselineTimes key={selected.id+routeIdentity(selected.state)+String(archive)} state={selected.state} readOnly={archive} onSave={values=>onSaveBaseline(selected.id,values)}/></div></section>:<p className="empty">{archive?'보관된 지난 여정이 없어요.':'진행·예정 단체가 없어요. 단체를 등록하거나 지난 여정을 확인해주세요.'}</p>}{selected&&<ArrivalDocuments onProgramDatesChange={async(start,end)=>{const nights=Math.round((Date.parse(end)-Date.parse(start))/86400000);await onEditDetails(selected.id,{name:selected.state.organization.name,...selected.state.counts,travelDate:start,visitDuration:(["당일","1박 2일","2박 3일","3박 4일"] as const)[nights]??selected.state.organization.visitDuration});}} registeredNames={groups.map(g=>g.state.organization.name)} key={selected.id+selected.travelDate} groupId={selected.id} date={selected.travelDate} groupName={selected.state.organization.name} token={documentToken} editable arrivalLunch={selected.state.organization.arrivalLunch} visitDuration={selected.state.organization.visitDuration} onArrivalLunchChange={included=>onArrivalLunchChange(selected.id,included)}/>}{selected&&renderSharing?.(selected)}</div>}</div></section>)}</div>
 {!visible.length&&<p className="empty">{archive?(archiveDate?'선택한 날짜에 지난 방문 기록이 없어요.':'이달의 지난 방문 기록이 없어요.'):'단체 등록을 눌러 방문 학교·단체를 추가해주세요.'}</p>}
 </section>
{archive&&<div className="archive-navigation"><button type="button" className="secondary archive-return" onClick={closeArchive}><ArrowLeft size={16} aria-hidden="true"/>현재 단체로 돌아가기</button></div>}
{!archive&&adminSettings}
{!archive&&<section className="past-visits-entry" aria-label="지난 방문 보관함"><div><h2>지난 방문 보관함 <span>{groups.filter(g=>isPastAdmission(g,referenceDate)).length}개</span></h2><p>입소일이 지난 단체의 일정과 기록을 확인하세요.</p></div><button type="button" id="past-visits-open" className="secondary" onClick={openArchive}>지난 방문 보기</button></section>}
{!documentToken&&<p className="admin-local-note">같은 브라우저에서만 공유되는 내부 시연입니다. 실제 센터 전송은 없습니다.</p>}
 {chatGroup&&<AdminChatDialog token={documentToken} onCancel={id=>onCancelMessage(chatGroup.id,id)} saving={selectionPending} saveFailed={chatSaveFailed} key={chatGroup.id} group={chatGroup} readOnly={isPastJourney(chatGroup,referenceDate)} onClose={()=>setChatGroupId(null)} onSend={(text,attachment)=>onSendMessage(chatGroup.id,text,attachment)} onAcknowledge={id=>onAcknowledgeMessage(chatGroup.id,id)}/>}
 {countGroup&&<AdminCountDialog key={countGroup.id} group={countGroup} onClose={()=>setCountGroupId(null)} onSave={counts=>onEditCounts(countGroup.id,counts)}/>}
 {detailsMode&&detailsGroup&&<GroupDetailsDialog key={detailsGroup.id+String(detailsMode.copy)} group={detailsGroup} copy={detailsMode.copy} onClose={()=>setDetailsMode(null)} onSave={input=>{if(detailsMode.copy){registrationIds.current=new Set(groups.map(g=>g.id));onCopy(detailsGroup.id,input);showDate(input.travelDate)}else {onEditDetails(detailsGroup.id,input);showDate(input.travelDate)}}}/>}<dialog ref={dateDialog} aria-labelledby="travel-date-title"><div className="dialog-head"><h2 id="travel-date-title">이동일 변경</h2><button className="icon-button" aria-label="이동일 창 닫기" onClick={()=>dateDialog.current?.close()}><X/></button></div><form onSubmit={e=>{e.preventDefault();if(!selected)return;try{onDateChange(selected.id,newDate);showDate(newDate);dateDialog.current?.close()}catch(e){setDateError((e as Error).message)}}}><p>{formatGroupName(selected?.state.organization.name)}</p><label>새 이동일<input required type="date" value={newDate} onChange={e=>setNewDate(e.target.value)}/></label><p className="fine">오늘({referenceDate}) 또는 이후 날짜로 저장하면 진행·예정 목록으로 이동하고, 지점·순서 편집과 인솔교사 화면이 활성화돼요. 이전 날짜는 지난 여정으로 보관돼요. 기존 기록은 그대로 유지돼요.</p>{newDate&&<p className="fine" role="status">{newDate<referenceDate?'선택한 날짜는 과거예요. 저장해도 조회 전용으로 유지돼요.':'선택한 날짜로 저장하면 지점·순서 편집과 인솔교사 화면을 사용할 수 있어요.'}</p>}{dateError&&<p role="alert" className="form-error">{dateError}</p>}<button className="primary" type="submit">이동일 저장</button></form></dialog>{locationPoint&&locationGroup&&!isPastJourney(locationGroup,referenceDate)&&<AdminLocationPicker key={locationGroup.id+locationPoint.id} name={locationPoint.name} initial={locationPoint.place} onClose={()=>setLocating(null)} onSave={place=>onSetPlace(locationGroup.id,locationPoint.id,place)}/>}<dialog className="group-delete-dialog" ref={deleteDialog} aria-labelledby="delete-group-title"><div className="dialog-head"><h2 id="delete-group-title">단체 삭제</h2><button className="icon-button" aria-label="삭제 창 닫기" onClick={()=>deleteDialog.current?.close()}><X/></button></div><p><strong>{formatGroupName(selected?.state.organization.name)}</strong> ({selected?.travelDate}) 단체를 삭제할까요?</p><p>이 단체의 여정, 이동 기록 {selected?.state.reports.length??0}건, 인원 변경 이력 {selected?.state.changes.length??0}건이 함께 삭제됩니다. 삭제 후 복구할 수 없어요.</p>{deleteError&&<p role="alert">{deleteError}</p>}<div className="group-delete-actions"><button type="button" className="secondary" onClick={()=>deleteDialog.current?.close()}>취소</button><button className="group-delete-button" onClick={()=>{if(!selected)return;try{onDelete(selected.id);deleteDialog.current?.close()}catch(e){setDeleteError((e as Error).message)}}}>단체와 기록 삭제</button></div></dialog><dialog className="registration-dialog" ref={dialog} aria-labelledby="registration-title"><div className="dialog-head"><h2 id="registration-title"><ThinkingNoteCloudIcon/>단체 등록</h2><button className="icon-button" aria-label="등록 창 닫기" onClick={()=>dialog.current?.close()}><X/></button></div><RegistrationForm key={formKey} onCreate={input=>{registrationIds.current=new Set(groups.map(g=>g.id));onCreate(input);showDate(input.travelDate);dialog.current?.close();requestAnimationFrame(()=>document.getElementById('admin-group-list')?.scrollIntoView({behavior:'smooth',block:'start'}))}}/></dialog></main>;
}
function RegistrationForm({onCreate}:{onCreate:(input:Registration)=>void}){
 const [nameSearchVersion,setNameSearchVersion]=useState(0);
 const [nameKind,setNameKind]=useState<GroupNameKind>('auto');
 const [originMode,setOriginMode]=useState<OriginMode>('school');
 const [visitDuration,setVisitDuration]=useState<VisitDuration|''>('');const [notes,setNotes]=useState('');const [programType,setProgramType]=useState<ProgramType|''>('');const [originPlace,setOriginPlace]=useState<PublicPlace|undefined>();const [name,setName]=useState('');const [date,setDate]=useState(today);const [participantCounts,setParticipantCounts]=useState<ParticipantCount>({youth:0,leaders:0});const [error,setError]=useState('');const submitting=useRef(false);
 return <form onSubmit={e=>{e.preventDefault();if(submitting.current)return;try{if(originMode==='other'&&!originPlace)throw Error('검색 결과에서 출발 장소를 선택해주세요.');const counts=normalizeCounts(participantCounts);submitting.current=true;onCreate({name,nameKind,originMode,programType,visitDuration,notes,travelDate:date,origin:originPlace?.name||name.trim(),originPlace,...counts,ic:true,bridge:true})}catch(e){submitting.current=false;setError((e as Error).message)}}}><GroupBasicFields name={name} onName={value=>{setName(value);setNameSearchVersion(v=>v+1)}} date={date} onDate={setDate} programType={programType} onProgram={setProgramType} duration={visitDuration} onDuration={setVisitDuration} notes={notes} onNotes={setNotes}/>
 <OriginSettings nameSearchVersion={nameSearchVersion} onNameComplete={setName} name={name} mode={originMode} onMode={setOriginMode} onSelect={setOriginPlace}/>
 <GroupNameKindField name={name} selectedName={originPlace?.name} originMode={originMode} value={nameKind} onChange={setNameKind}/><ParticipantEditor name={name} value={participantCounts} onChange={setParticipantCounts}/>{error&&<p className="form-error" role="alert">{error}</p>}<button className="primary" type="submit">단체 등록하기<Check size={18}/></button></form>;
}
function FlagLabel(){return <MapPin size={17} aria-hidden="true"/>}


