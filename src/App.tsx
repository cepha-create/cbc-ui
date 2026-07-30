// src/App.tsx

import { useEffect, useState, useRef } from 'react';
import { Box, Flex, Stack, Spinner, Center } from '@chakra-ui/react';
import {
  BrowserRouter,
  useLocation,
  useNavigate,
  useMatch,
  Navigate,
} from 'react-router-dom';
import { BottomSection }   from './bottom-section';
import { MiddleSection }   from './middle-section';
import { Sidebar }         from './sidebar';
import { SidebarProvider } from './sidebar-context';
import { TopSection }      from './top-section';
import { Login }           from './pages/login';
import { Register }        from './pages/register';
import { ForgotPassword }  from './pages/forgot-password';
import { ResetPassword }   from './pages/reset-password';
import { Credits }         from './pages/Credits';
import { FormModal }       from './FormModal';
import { AuthProvider }    from './context/AuthContext';
import { BackendStatusProvider } from './context/BackendStatusContext';
import { useAuth }         from './context/useAuth';
import { VersionChecker }  from './VersionChecker';

export interface Message {
  id:            string;
  user_prompt:   string;
  answer:        string | null;
  image_payload: string | null;
  mode:          string | null;
  intent:        string | null;
  error?:        boolean;
  created_at:    string;
}

export interface Thread {
  id:         string;
  name:       string;
  created_at: string;
  grade:      string | null;
  subject:    string | null;
  mode:       string | null;
}

function LoadingScreen() {
  return (
    <Center minH="100dvh">
      <Spinner size="xl" />
    </Center>
  );
}

function AppContent() {
  const [grade,   setGrade]   = useState('Grade 8');
  const [subject, setSubject] = useState('Science');
  const [mode,    setMode]    = useState('Learning');

  // ── Thread state --─────────────────────────────────────────────────────────
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages,       setMessages]       = useState<Message[]>([]);
  const [threads,        setThreads]        = useState<Thread[]>([]);
  const [threadLoading,  setThreadLoading]  = useState(false);

  const loadGenerationRef = useRef(0);
  const skipNextRouteSyncRef = useRef(false);
  const { user, loading } = useAuth();
  
  // Router Hooks
  const navigate = useNavigate();
  const location = useLocation();
  const matchThread = useMatch('/thread/:threadId');
  const routeThreadId = matchThread?.params?.threadId;

  const authModalPaths = ['/login', '/register', '/forgot-password', '/reset-password'];
  const isAuthPage = authModalPaths.includes(location.pathname);
  const isCreditsPage = location.pathname === '/credits';
  const isModalPage = isAuthPage || isCreditsPage;

  // Protect against race conditions when wiping state via Back button
  const activeThreadIdRef = useRef(activeThreadId);
  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);

  // ── Load thread list when user is available ──────────────────────────────
  useEffect(() => {
    if (!user) return;
    import('./lib/auth').then(({ apiFetch }) => {
      apiFetch('/api/v1/threads')
        .then(r => r.json())
        .then((data: Thread[]) => setThreads(data))
        .catch(() => {});
    });
  }, [user]);

  // ── Load a thread's messages by id (no navigation) ────────────────────────
  const loadThreadById = async (id: string) => {
    const myGeneration = ++loadGenerationRef.current;
    setActiveThreadId(id);
    setThreadLoading(true);

    try {
      const { apiFetch } = await import('./lib/auth');
      const res = await apiFetch(`/api/v1/threads/${id}/messages`);
      
      if (loadGenerationRef.current !== myGeneration) return;

      if (res.ok) {
        const data: Message[] = await res.json();
        if (loadGenerationRef.current !== myGeneration) return;
        setMessages(data);
      }
    } finally {
      if (loadGenerationRef.current === myGeneration) {
        setThreadLoading(false);
      }
    }
  };

  // ── URL Sync 1: Wipe state ONLY when safely returning to home ('/') ───────
  useEffect(() => {
    if (location.pathname === '/' && activeThreadIdRef.current !== null) {
      loadGenerationRef.current++;
      setActiveThreadId(null);
      setMessages([]);
      setThreadLoading(false);
    }
  }, [location.pathname]);

  // ── URL Sync 2: Load new thread when URL changes explicitly ──────────────
  useEffect(() => {
    if (skipNextRouteSyncRef.current) {
      skipNextRouteSyncRef.current = false;
      return;
    }
    if (!routeThreadId) return;
    if (routeThreadId === activeThreadId) return;
    loadThreadById(routeThreadId);
  }, [routeThreadId, activeThreadId]);

  // ── Once the threads list arrives, restore dropdowns for the active thread ─
  useEffect(() => {
    if (!activeThreadId || threads.length === 0) return;
    const thread = threads.find(t => t.id === activeThreadId);
    if (thread) {
      if (thread.grade)   setGrade(thread.grade);
      if (thread.subject) setSubject(thread.subject);
      if (thread.mode)    setMode(thread.mode);
    }
  }, [threads, activeThreadId]);

  const selectThread = (thread: Thread) => {
    if (thread.grade)   setGrade(thread.grade);
    if (thread.subject) setSubject(thread.subject);
    if (thread.mode)    setMode(thread.mode);
    navigate(`/thread/${thread.id}`);
  };

  const startNewChat = () => {
    skipNextRouteSyncRef.current = true;
    loadGenerationRef.current++;
    setActiveThreadId(null);
    setMessages([]);
    setThreadLoading(false);
    navigate('/');
  };

  // ── Grade/Subject change mid-conversation → start a new chat ─────────────
  const handleGradeChange = (newGrade: string) => {
    if (messages.length > 0) {
      startNewChat();
    }
    setGrade(newGrade);
  };

  const handleSubjectChange = (newSubject: string) => {
    if (messages.length > 0) {
      startNewChat();
    }
    setSubject(newSubject);
  };

  const deleteThread = async (threadId: string) => {
    const { apiFetch } = await import('./lib/auth');
    const res = await apiFetch(`/api/v1/threads/${threadId}`, { method: 'DELETE' });
    if (!res.ok) return;
    setThreads(prev => prev.filter(t => t.id !== threadId));

    if (activeThreadId === threadId || threadId === routeThreadId) {
      loadGenerationRef.current++;
      setActiveThreadId(null);
      setMessages([]);
      setThreadLoading(false);
      navigate('/', { replace: true });
    }
  };

  // ── Send a message ────────────────────────────────────────────────────────
  const sendMessage = async (prompt: string, signal?: AbortSignal) => {
    if (threadLoading) return;
    if (routeThreadId && routeThreadId !== activeThreadId) return;

    const { apiFetch } = await import('./lib/auth');

    let activeId = activeThreadId;
    const isFirstMessage = !activeId;


    const optimistic: Message = {
      id:            crypto.randomUUID(),
      user_prompt:   prompt,
      answer:        null,
      image_payload: null,
      mode,
      intent:        null,
      created_at:    new Date().toISOString(),
    };
    
    // Instantly renders the chat view without being overwritten
    setMessages(prev => [...prev, optimistic]);

    let res: Response;
    try {
      res = await apiFetch('/api/v1/chat', {
        method: 'POST',
        body: JSON.stringify({
          user_prompt: prompt,
          thread_id:   activeId,
          mode,
          grade,
          subject,
        }),
        signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages(prev => prev.filter(m => m.id !== optimistic.id));
        return;
      }
      setMessages(prev =>
        prev.map(m =>
          m.id === optimistic.id
            ? { ...m, answer: 'Something went wrong. Please try again.', error: true }
            : m
        )
      );
      return;
    }

    if (!res.ok) {
      if (res.status === 402) {
        setMessages(prev =>
          prev.map(m =>
            m.id === optimistic.id
              ? {
                  ...m,
                  answer: "You've used all your free questions. Upgrade to Premium for unlimited access — click Upgrade in the sidebar.",
                  error: true,
                }
              : m
          )
        );
        return;
      }
      if (res.status === 403) {
        setMessages(prev =>
          prev.map(m =>
            m.id === optimistic.id
              ? {
                  ...m,
                  answer: "Please log out and log back in to continue.",
                  error: true,
                }
              : m
          )
        );
        return;
      }
      setMessages(prev =>
        prev.map(m =>
          m.id === optimistic.id
            ? { ...m, answer: 'Something went wrong. Please try again.', error: true }
            : m
        )
      );
      return;
    }

    const data = await res.json();

    setMessages(prev =>
      prev.map(m =>
        m.id === optimistic.id
          ? { ...m, answer: data.answer, image_payload: data.image_payload, intent: data.intent }
          : m
      )
    );

    // Safeguard: Catch multiple JSON naming conventions from the backend
    const returnedThreadId = data.thread_id || data.threadId || data.id;

    if (isFirstMessage && !activeId && returnedThreadId) {
      const newThread: Thread = {
        id:         returnedThreadId,
        name:       prompt.slice(0, 60),
        created_at: new Date().toISOString(),
        grade,
        subject,
        mode,
      };
      
      setActiveThreadId(returnedThreadId);
      setThreads(prev => [newThread, ...prev]);
      navigate(`/thread/${returnedThreadId}`, { replace: true });
    } else if (isFirstMessage) {
      setThreads(prev =>
        prev.map(t =>
          t.id === activeId
            ? { ...t, name: prompt.slice(0, 60), grade, subject, mode }
            : t
        )
      );
    }
  };

  useEffect(() => {
    if (!loading && user && isAuthPage) {
      navigate('/', { replace: true });
    }
  }, [loading, user, isAuthPage, navigate]);

  useEffect(() => {
    if (!loading && !user && isCreditsPage) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, isCreditsPage, navigate]);

  if (loading) return <LoadingScreen />;

  if (!user && !isModalPage) {
    return <Navigate to="/login" replace />;
  }

  // Handle URL fallbacks strictly inside AppContent
  const isValidPath = location.pathname === '/' || isAuthPage || isCreditsPage || matchThread;
  if (!isValidPath) {
    return <Navigate to="/" replace />;
  }

  return (
    <Flex h="100dvh" w="100vw" overflow="hidden" position="relative">
      <VersionChecker />
      <Sidebar
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={selectThread}
        onNewChat={startNewChat}
        onDeleteThread={deleteThread}
      />
      <Box flex="1" w="full" h="full" overflow="hidden">
        <Stack h="full" gap={0}>
          <Box flexShrink={0}>
            <TopSection
              grade={grade}     setGrade={handleGradeChange}
              subject={subject} setSubject={handleSubjectChange}
              mode={mode}       setMode={setMode}
            />
          </Box>

          <Box flex='1' overflow='hidden'>
            <MiddleSection
              messages={messages}
              onSend={sendMessage}
              loading={threadLoading || (!!routeThreadId && routeThreadId !== activeThreadId)}
            />
          </Box>

          <Box flexShrink={0}>
            <BottomSection />
          </Box>
        </Stack>

        <FormModal isOpen={isModalPage}>
          {location.pathname === '/login' && <Login />}
          {location.pathname === '/register' && <Register />}
          {location.pathname === '/forgot-password' && <ForgotPassword />}
          {location.pathname === '/reset-password' && <ResetPassword />}
          {location.pathname === '/credits' && <Credits />}
        </FormModal>
      </Box>
    </Flex>
  );
}

// Wrapping AppContent directly preserves state gracefully during routing.
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <BackendStatusProvider>
          <SidebarProvider>
            <AppContent />
          </SidebarProvider>
        </BackendStatusProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;