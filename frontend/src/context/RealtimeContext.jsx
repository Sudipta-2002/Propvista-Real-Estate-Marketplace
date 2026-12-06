import { createContext, useContext, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { invalidateCachePrefix } from '../utils/dataCache';

const RealtimeContext = createContext(null);

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const RealtimeProvider = ({ children }) => {
  const { user, logout, refreshUser } = useAuth();
  const listenersRef = useRef(new Set());
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    const token = localStorage.getItem('marketplace_token');
    const url = token
      ? `${API_BASE_URL}/events?token=${encodeURIComponent(token)}`
      : `${API_BASE_URL}/events`;

    const es = new EventSource(url);

    const handleEvent = (rawEvent) => {
      let parsed;
      try {
        parsed = JSON.parse(rawEvent.data);
      } catch {
        return;
      }

      const { type, payload = {} } = parsed;
      const currentUser = userRef.current;
      const currentUserId = currentUser?._id ? String(currentUser._id) : null;
      const isFromOther = !payload.actorId || String(payload.actorId) !== currentUserId;
      const isTargetedUser =
        Boolean(currentUserId) &&
        Array.isArray(payload.targetUserIds) &&
        payload.targetUserIds.map(String).includes(currentUserId);

      // Global cache invalidation so unmounted pages never hold stale data
      if (type === 'property:created') {
        invalidateCachePrefix('user:');
        if (
          isFromOther &&
          currentUser &&
          ['Admin', 'Super Admin'].includes(currentUser.role)
        ) {
          toast.success(`New property submitted: "${payload.title || 'Pending Review'}"`, {
            id: `prop-new-${payload.propertyId}`,
          });
        }
      } else if (
        type === 'property:updated' ||
        type === 'property:deleted' ||
        type === 'property:approval_updated'
      ) {
        invalidateCachePrefix('properties:list:');
        if (payload.propertyId) {
          invalidateCachePrefix(`property:detail:${payload.propertyId}`);
          invalidateCachePrefix(`property:related:`);
        }
        invalidateCachePrefix('user:');

        if (
          type === 'property:approval_updated' &&
          isFromOther &&
          isTargetedUser
        ) {
          toast.success(
            `Property listing status updated to ${payload.approvalStatus}`,
            { id: `prop-status-${payload.propertyId}` }
          );
        }
      } else if (type === 'review:created') {
        if (payload.propertyId) {
          invalidateCachePrefix(`property:reviews:${payload.propertyId}`);
          invalidateCachePrefix(`property:detail:${payload.propertyId}`);
        }
        invalidateCachePrefix('properties:list:');
        invalidateCachePrefix('user:');
      } else if (type === 'seller:approval_updated') {
        invalidateCachePrefix('properties:list:');
        invalidateCachePrefix('property:detail:');
        invalidateCachePrefix('user:');
        if (currentUserId && String(payload.sellerId) === currentUserId) {
          refreshUser();
          if (payload.approvalStatus === 'Approved') {
            toast.success(
              payload.partnerCode
                ? `Account approved! Your Partner Code: ${payload.partnerCode}`
                : 'Your seller account has been approved!',
              { id: 'seller-approved-live' }
            );
          }
        }
      } else if (type === 'user:registered') {
        invalidateCachePrefix('user:');
        if (
          isFromOther &&
          payload.isSeller &&
          currentUser &&
          ['Admin', 'Super Admin'].includes(currentUser.role)
        ) {
          toast.success(`New ${payload.role} registration awaiting review`, {
            id: `seller-reg-${payload.userId}`,
          });
        }
      } else if (type === 'user:suspension_updated') {
        invalidateCachePrefix('user:');
        if (currentUserId && String(payload.userId) === currentUserId && payload.isSuspended) {
          toast.error('Your account has been suspended by Super Admin.', {
            id: 'live-suspended',
          });
          logout();
          return;
        }
      } else if (type === 'user:deleted') {
        invalidateCachePrefix('user:');
        invalidateCachePrefix('properties:list:');
        if (currentUserId && String(payload.userId) === currentUserId) {
          toast.error('Your account has been removed by Administrator.', {
            id: 'live-deleted',
          });
          logout();
          return;
        }
      } else if (type === 'agency:updated') {
        invalidateCachePrefix('user:');
        if (
          currentUserId &&
          String(payload.subAgentId) === currentUserId &&
          (payload.action === 'subagent_removed' ||
            (payload.action === 'subagent_block' && payload.isBlocked))
        ) {
          toast.error('Your agency access has been revoked.', { id: 'live-subagent-blocked' });
          logout();
          return;
        }
      } else if (type === 'profile:updated') {
        invalidateCachePrefix('properties:list:');
        invalidateCachePrefix('property:detail:');
        invalidateCachePrefix('user:');
      } else if (type === 'lead:updated') {
        invalidateCachePrefix('user:');
        if (isFromOther && isTargetedUser) {
          const msg =
            payload.action === 'created'
              ? 'New property enquiry received!'
              : payload.action === 'reply'
                ? 'New reply received on an enquiry!'
                : payload.action === 'status'
                  ? `Enquiry stage updated to "${payload.status}"`
                  : null;
          if (msg) {
            toast.success(msg, { id: `lead-live-${payload.leadId}-${payload.action}` });
          }
        }
      } else if (type === 'visit:updated') {
        invalidateCachePrefix('user:');
        if (isFromOther && isTargetedUser) {
          const msg =
            payload.action === 'created'
              ? 'New site visit request received!'
              : payload.action === 'status'
                ? `Site visit marked as ${payload.status}`
                : null;
          if (msg) {
            toast.success(msg, { id: `visit-live-${payload.visitId}-${payload.status || 'new'}` });
          }
        }
      } else if (type === 'visit:slots_updated') {
        // Silent slot availability refresh for PropertyDetail; never shows a toast
      } else if (type === 'contact:updated') {
        invalidateCachePrefix('user:');
        if (
          isFromOther &&
          currentUser &&
          ['Admin', 'Super Admin'].includes(currentUser.role)
        ) {
          toast.success('New Contact Us message received', {
            id: `contact-live-${payload.messageId}`,
          });
        }
      } else if (type === 'admin:users_updated') {
        invalidateCachePrefix('user:');
      }

      listenersRef.current.forEach((listener) => {
        try {
          listener(parsed);
        } catch {
          // Ignore individual subscriber errors
        }
      });
    };

    es.addEventListener('marketplace', handleEvent);

    return () => {
      es.removeEventListener('marketplace', handleEvent);
      es.close();
    };
    // Reconnect SSE stream whenever authenticated user identity or role changes
  }, [user?._id, user?.role]);

  const subscribe = (listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  };

  return (
    <RealtimeContext.Provider value={{ subscribe }}>
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtimeEvent = (handler) => {
  const ctx = useContext(RealtimeContext);
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!ctx) return undefined;
    return ctx.subscribe((evt) => handlerRef.current?.(evt));
  }, [ctx]);
};
