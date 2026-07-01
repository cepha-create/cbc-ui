// src/FormModal.tsx

import { Dialog, IconButton } from "@chakra-ui/react";
import { useNavigate, useLocation } from "react-router-dom";
import { LuX } from "react-icons/lu";
import { useEffect, useRef } from "react";

export function FormModal({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Tracks the most recent NON-modal path the user was on (e.g.
  // /thread/abc123 or /). Updated on every render where the current path
  // isn't itself a modal page — so by the time the modal opens, this
  // already holds the correct "page underneath" to return to.
  const lastNonModalPath = useRef<string>('/');

  const isCurrentPathModal =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password' ||
    location.pathname === '/reset-password' ||
    location.pathname === '/credits';

  if (!isCurrentPathModal) {
    lastNonModalPath.current = location.pathname;
  }

  const closeModal = () => {
    navigate(lastNonModalPath.current);
  };

  // Safety net: if Chakra's dialog ever fails to clean up its body-level
  // side effects on close (pointer-events / overflow lock), force them
  // back to normal.
  useEffect(() => {
    if (!isOpen) {
      document.body.style.pointerEvents = 'auto';
      document.body.style.overflow = 'unset';
    }
  }, [isOpen]);

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(e) => {
        if (!e.open) closeModal();
      }}
      // FIX: `initialFocusEl` must return HTMLElement | null per Chakra's
      // MaybeElement type. The earlier crash ("initialFocus was specified
      // but was not a node") happened on rapid open/close because the
      // anchor button can momentarily not exist in the DOM. Falling back
      // to `null` (not `undefined`, which Chakra's type doesn't accept)
      // tells the focus trap "nothing specific, use default behavior."
      initialFocusEl={() => document.getElementById('form-modal-focus-anchor')}
    >
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content position='relative'>
          {/* Invisible, always-present focusable anchor — guarantees the
              focus-trap always has somewhere valid to land, regardless of
              what page is rendered inside (login, register, credits). */}
          <button
            id='form-modal-focus-anchor'
            aria-hidden='true'
            tabIndex={-1}
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              padding: 0,
              margin: 0,
              overflow: 'hidden',
              opacity: 0,
              border: 'none',
            }}
          />

          {/* Close button — returns to wherever the user was before. */}
          <IconButton
            aria-label='Close'
            variant='ghost'
            size='sm'
            position='absolute'
            top='3'
            right='3'
            zIndex='1'
            onClick={closeModal}
          >
            <LuX size={18} />
          </IconButton>

          <Dialog.Body p={6} pt={10}>
            {children}
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}