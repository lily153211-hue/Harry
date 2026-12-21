import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../utils/format';

export function NotificationBell() {
  const {
    myNotifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketId,
    currentUser,
    setAdminTab,
    setUserTab,
  } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleOpenItem = (notiId: string, ticketId?: string) => {
    markNotificationRead(notiId);
    if (ticketId) {
      setSelectedTicketId(ticketId);
      if (currentUser?.role === 'admin') {
        setAdminTab('repairs');
      } else {
        setUserTab('my_repairs');
      }
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="การแจ้งเตือน"
        className="relative flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-accent text-white text-[10px] font-semibold tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden animate-fade-in-up">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              การแจ้งเตือน
              {unreadCount > 0 && (
                <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                  ({unreadCount} รายการใหม่)
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                อ่านทั้งหมด
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {myNotifications.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                ยังไม่มีการแจ้งเตือนในขณะนี้
              </div>
            ) : (
              myNotifications.slice(0, 12).map((noti) => (
                <button
                  key={noti.id}
                  type="button"
                  onClick={() => handleOpenItem(noti.id, noti.relatedTicketId)}
                  className={`w-full text-left px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer ${
                    !noti.isRead ? 'bg-accent-soft/50' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-sm ${
                        !noti.isRead
                          ? 'font-semibold text-slate-900 dark:text-slate-100'
                          : 'font-medium text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {noti.title}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {formatRelativeTime(noti.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {noti.message}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
