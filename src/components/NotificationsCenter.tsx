import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  FolderKanban,
  Info,
  Package,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  TrendingUp,
  UserCheck,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
  X
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  ErpNotification,
  ErpNotificationCategory,
  ErpNotificationSeverity
} from '../types/erp';
import {
  NOTIFICATION_CATEGORY_LABELS,
  formatNotificationRelativeTime
} from '../utils/notificationEngine';

type FilterTab = 'all' | 'unread' | 'alerts' | 'events';

const getCategoryIcon = (category: ErpNotificationCategory): React.ElementType => {
  switch (category) {
    case 'finance':
      return Wallet;
    case 'selling':
      return TrendingUp;
    case 'buying':
      return ShoppingBag;
    case 'stock':
      return Package;
    case 'hr':
      return UserCheck;
    case 'healthcare':
      return Stethoscope;
    case 'maintenance':
      return Wrench;
    case 'projects':
      return FolderKanban;
    case 'system':
    default:
      return Bell;
  }
};

const getSeverityBadgeStyle = (severity: ErpNotificationSeverity): string => {
  switch (severity) {
    case 'urgent':
      return 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/70';
    case 'warning':
      return 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-900/70';
    case 'success':
      return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-900/70';
    case 'info':
    default:
      return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-900/70';
  }
};

const getSeverityOverlayIcon = (severity: ErpNotificationSeverity): React.ElementType => {
  switch (severity) {
    case 'urgent':
    case 'warning':
      return AlertTriangle;
    case 'success':
      return CheckCircle2;
    case 'info':
    default:
      return Info;
  }
};

export const NotificationsCenter: React.FC = () => {
  const {
    language,
    notifications,
    unreadNotificationsCount,
    notificationPrefs,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    clearReadNotifications,
    updateNotificationPrefs,
    navigateFromNotification,
    notifyEvent,
    currentUser,
    openUserProfile
  } = useErp();

  const isAr = language === 'ar';
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'feed' | 'preferences'>('feed');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'unread':
        return notifications.filter(n => !n.readAt);
      case 'alerts':
        return notifications.filter(n => n.isLiveAlert);
      case 'events':
        return notifications.filter(n => !n.isLiveAlert);
      case 'all':
      default:
        return notifications;
    }
  }, [notifications, activeFilter]);

  const urgentCount = useMemo(
    () => notifications.filter(n => !n.readAt && n.severity === 'urgent').length,
    [notifications]
  );

  const hasReadItems = useMemo(() => notifications.some(n => Boolean(n.readAt)), [notifications]);

  const handleNotificationClick = (item: ErpNotification) => {
    navigateFromNotification(item);
    setIsOpen(false);
  };

  const handleToggleDesktopPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPerm('unsupported');
      return;
    }
    if (!notificationPrefs.enableDesktopPush) {
      let perm = window.Notification.permission;
      if (perm === 'default') {
        try {
          perm = await window.Notification.requestPermission();
        } catch {
          perm = window.Notification.permission;
        }
      }
      setBrowserPerm(perm);
      if (perm === 'granted') {
        updateNotificationPrefs({ enableDesktopPush: true });
      } else {
        updateNotificationPrefs({ enableDesktopPush: false });
      }
    } else {
      updateNotificationPrefs({ enableDesktopPush: false });
    }
  };

  const handleSendTestAlert = () => {
    notifyEvent({
      titleAr: 'اختبار نظام الإشعارات',
      titleEn: 'Notification System Check',
      messageAr: 'إشعارات النظام الفورية وصوت التنبيه يعملان بنجاح.',
      messageEn: 'Live system notifications and chime alert are active.',
      category: 'system',
      severity: 'success',
      targetTab: 'dashboard'
    });
  };

  const categoryEntries = Object.entries(NOTIFICATION_CATEGORY_LABELS) as Array<
    [ErpNotificationCategory, { ar: string; en: string }]
  >;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(prev => !prev);
          setViewMode('feed');
        }}
        aria-label={isAr ? 'الإشعارات والتنبيهات' : 'Notifications'}
        title={isAr ? 'الإشعارات والتنبيهات' : 'Notifications'}
        className={`relative p-1.5 rounded-lg transition-colors flex items-center justify-center ${
          isOpen
            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadNotificationsCount > 0 && (
          <span
            className={`absolute -top-1 ${
              isAr ? '-left-1' : '-right-1'
            } min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold leading-none flex items-center justify-center tabular-nums text-white ${
              urgentCount > 0 ? 'bg-rose-600' : 'bg-indigo-600'
            }`}
          >
            {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className={`absolute top-full mt-2 w-[calc(100vw-2rem)] sm:w-[400px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 ${
            isAr ? 'left-0' : 'right-0'
          }`}
        >
          {/* Top Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
            <div className="flex items-center gap-2 min-w-0">
              {viewMode === 'preferences' && (
                <button
                  type="button"
                  onClick={() => setViewMode('feed')}
                  className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                  aria-label={isAr ? 'رجوع' : 'Back'}
                >
                  {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                </button>
              )}
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {viewMode === 'preferences'
                  ? isAr
                    ? 'تفضيلات الإشعارات'
                    : 'Notification Settings'
                  : isAr
                  ? 'مركز الإشعارات والتنبيهات'
                  : 'Notifications Center'}
              </h2>
              {viewMode === 'feed' && unreadNotificationsCount > 0 && (
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  ({unreadNotificationsCount} {isAr ? 'جديد' : 'new'})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {viewMode === 'feed' && unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  title={isAr ? 'تحديد الكل كمقروء' : 'Mark all as read'}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              {viewMode === 'feed' && hasReadItems && (
                <button
                  type="button"
                  onClick={clearReadNotifications}
                  title={isAr ? 'مسح الإشعارات المقروءة' : 'Clear read notifications'}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode(prev => (prev === 'feed' ? 'preferences' : 'feed'))}
                title={isAr ? 'إعدادات الإشعارات' : 'Notification Preferences'}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'preferences'
                    ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'feed' ? (
            <>
              {/* Filter Tabs */}
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-white dark:bg-slate-900">
                {(
                  [
                    { id: 'all', labelAr: 'الكل', labelEn: 'All', count: notifications.length },
                    {
                      id: 'unread',
                      labelAr: 'غير مقروءة',
                      labelEn: 'Unread',
                      count: unreadNotificationsCount
                    },
                    {
                      id: 'alerts',
                      labelAr: 'تنبيهات ذكية',
                      labelEn: 'Smart Alerts',
                      count: notifications.filter(n => n.isLiveAlert).length
                    },
                    {
                      id: 'events',
                      labelAr: 'العمليات',
                      labelEn: 'Activity',
                      count: notifications.filter(n => !n.isLiveAlert).length
                    }
                  ] as const
                ).map(tab => {
                  const active = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                        active
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                      <span className="tabular-nums opacity-75">{tab.count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Feed List */}
              <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {filteredNotifications.length === 0 ? (
                  <div className="px-6 py-10 text-center space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                      <BellOff className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {!notificationPrefs.enableSystemNotification
                        ? isAr
                          ? 'إشعارات النظام متوقفة حالياً'
                          : 'System Notifications Disabled'
                        : activeFilter === 'unread'
                        ? isAr
                          ? 'لا توجد إشعارات غير مقروءة'
                          : 'No unread notifications'
                        : isAr
                        ? 'لا توجد إشعارات حالياً'
                        : 'No notifications yet'}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed max-w-xs mx-auto">
                      {!notificationPrefs.enableSystemNotification
                        ? isAr
                          ? 'تم إيقاف إشعارات النظام من إعدادات الإشعارات. يمكنك إعادة تفعيلها في أي وقت.'
                          : 'System notifications are turned off in your preferences.'
                        : isAr
                        ? 'تظهر هنا تنبيهات الفواتير المتأخرة، نواقص المخزون، طلبات الموظفين، وسجل العمليات الفورية تلقائياً.'
                        : 'Overdue invoices, low stock alerts, HR requests, and live system operations appear here automatically.'}
                    </p>
                    {!notificationPrefs.enableSystemNotification && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          if (currentUser?.id) openUserProfile(currentUser.id, 'notifications');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        <span>{isAr ? 'فتح إعدادات الإشعارات' : 'Open Notification Settings'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  filteredNotifications.map(item => {
                    const isUnread = !item.readAt;
                    const IconComp = item.isLiveAlert
                      ? getCategoryIcon(item.category)
                      : getSeverityOverlayIcon(item.severity);
                    const catLabel = isAr
                      ? NOTIFICATION_CATEGORY_LABELS[item.category].ar
                      : NOTIFICATION_CATEGORY_LABELS[item.category].en;

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleNotificationClick(item)}
                        className={`group flex items-start gap-3 px-3.5 py-3 cursor-pointer transition-colors ${
                          isUnread
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/35'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${getSeverityBadgeStyle(
                            item.severity
                          )}`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-xs leading-snug truncate ${
                                isUnread
                                  ? 'font-bold text-slate-900 dark:text-white'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {isAr ? item.titleAr : item.titleEn}
                            </p>
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0 mt-1"
                                aria-label={isAr ? 'غير مقروء' : 'Unread'}
                              />
                            )}
                          </div>

                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                            {isAr ? item.messageAr : item.messageEn}
                          </p>

                          <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            <span>{catLabel}</span>
                            {item.refNumber && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{item.refNumber}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatNotificationRelativeTime(item.createdAt, language)}
                            </span>
                          </div>
                        </div>

                        <div
                          className="flex flex-col items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                          onClick={e => e.stopPropagation()}
                        >
                          {isUnread && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(item.id)}
                              title={isAr ? 'تحديد كمقروء' : 'Mark as read'}
                              className="p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => dismissNotification(item.id)}
                            title={isAr ? 'إخفاء الإشعار' : 'Dismiss'}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            /* Preferences View */
            <div className="max-h-[420px] overflow-y-auto p-4 space-y-4">
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{isAr ? 'وسائل التنبيه الفوري' : 'Delivery Channels'}</span>
                </div>

                <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {isAr ? 'الإشعارات المنبثقة داخل الشاشة' : 'In-App Toast Popups'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {isAr ? 'عرض إشعار مختصر أسفل الشاشة عند تنفيذ العمليات' : 'Show brief popup banner on new events'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPrefs.enableToasts}
                    onChange={e => updateNotificationPrefs({ enableToasts: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer">
                  <div className="flex items-center gap-2">
                    {notificationPrefs.enableSound ? (
                      <Volume2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {isAr ? 'صوت تنبيه هادئ' : 'Notification Chime Sound'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {isAr ? 'نغمة خفيفة عند وصول إشعار أو تنبيه جديد' : 'Subtle chime when new events arrive'}
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPrefs.enableSound}
                    onChange={e => updateNotificationPrefs({ enableSound: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600 rounded"
                  />
                </label>

                <div className="flex items-center justify-between gap-3 py-1.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {isAr ? 'إشعارات سطح المكتب (المتصفح)' : 'Browser Desktop Notifications'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {browserPerm === 'unsupported'
                        ? isAr
                          ? 'غير مدعوم في هذا المتصفح'
                          : 'Unsupported in this browser'
                        : browserPerm === 'denied'
                        ? isAr
                          ? 'تم رفض الإذن من إعدادات المتصفح'
                          : 'Blocked in browser site settings'
                        : isAr
                        ? 'إظهار تنبيهات النظام حتى في التبويبات الأخرى'
                        : 'Show native OS alerts when granted'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={browserPerm === 'unsupported' || browserPerm === 'denied'}
                    checked={notificationPrefs.enableDesktopPush && browserPerm === 'granted'}
                    onChange={() => void handleToggleDesktopPush()}
                    className="w-4 h-4 accent-indigo-600 rounded disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {isAr ? 'فئات التنبيهات المفعّلة' : 'Enabled Alert Categories'}
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {categoryEntries.map(([catKey, labels]) => (
                    <label
                      key={catKey}
                      className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-xs text-slate-700 dark:text-slate-200"
                    >
                      <span>{isAr ? labels.ar : labels.en}</span>
                      <input
                        type="checkbox"
                        checked={notificationPrefs.categories[catKey] !== false}
                        onChange={e =>
                          updateNotificationPrefs(prev => ({
                            ...prev,
                            categories: {
                              ...prev.categories,
                              [catKey]: e.target.checked
                            }
                          }))
                        }
                        className="w-3.5 h-3.5 accent-indigo-600 rounded"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSendTestAlert}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                >
                  {isAr ? 'اختبار التنبيه' : 'Test Alert'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      if (currentUser?.id) openUserProfile(currentUser.id, 'notifications');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {isAr ? 'كافة الإعدادات' : 'Full Settings'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('feed')}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {isAr ? 'تم' : 'Done'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
