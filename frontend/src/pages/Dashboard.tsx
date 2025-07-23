import React, { useCallback, useEffect,useRef, useState } from 'react';
import { Edit, Trash2, X, Plus, History} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import JoinCourseModal from './modals/JoinCourseModal';
import CreateCourseModal from './modals/CreateCourseModal';
import DeleteCourseModal from './modals/DeleteCourseModal';
import CourseModal from './modals/CourseModal';
import SourceModal from './modals/SourceModal';
import EditChatTitleModal from './modals/EditChatTitleModal';

type User = {
  email: string;
  role: 'professor' | 'student';
  first_name?: string;
  last_name?: string;
};
type ChatSession = {
  id: number;
  title: string;
};

const Dashboard: React.FC = () => {
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [editTitleModalOpen, setEditTitleModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<ChatSession | null>(null);
  const sessionIdRef = useRef<number | null>(null);
  const [ragChunks, setRagChunks] = useState<string[] | null>(null);
  const [confirmCode, setConfirmCode] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [activeMenuIndex, setActiveMenuIndex] = useState<number | null>(null);
  const [isCourseViewModalOpen, setIsCourseViewModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);
  const [isCourseEditModalOpen, setIsCourseEditModalOpen] = useState(false);
  const [myCourses, setMyCourses] = useState([]);
  const [user, setUser] = useState<User | null>(null);
  const typingIndexRef = useRef<number>(-1);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);

  const handleEditTitle = (session: ChatSession) => {
    setEditingSession(session);
    setEditTitleModalOpen(true);
  };
  
  

  const loadSessions = useCallback(async () => {
    if (!selectedCourse) return;
    const token = localStorage.getItem('token');
    const res = await api.get(`/courses/${selectedCourse.id}/chat-sessions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setSessions(res.data);
  }, [selectedCourse]);
  

type ChatMessage = {
  id: number;
  sender: 'user' | 'bot';
  text: string;
  timestamp?: string;
};

const loadSessionMessages = useCallback(async (sessionId: number) => {
  const token = localStorage.getItem('token');
  const res = await api.get<ChatMessage[]>(`/courses/chat-sessions/${sessionId}/messages`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const formatted = res.data.map((msg) => ({
    sender: msg.sender,
    text: msg.text,
  }));

  setMessages(formatted);

  const fullSession = sessions.find((s) => s.id === sessionId);
  if (fullSession) setActiveSession(fullSession);

  sessionIdRef.current = sessionId; // ✅ critical: sync for streaming consistency
}, [sessions]);



const startNewChat = useCallback(async (message?: string): Promise<ChatSession | null> => {
  try {
    const prompt = message?.trim() || 'Untitled Chat';
    const token = localStorage.getItem('token');
    const res = await api.post(`/courses/${selectedCourse.id}/chat-sessions`, {
      question: prompt,
      title: prompt.slice(0, 50),
    }, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await loadSessions();
    setMessages([]);
    setActiveSession(res.data);
    return res.data;
  } catch (err) {
    console.error("Failed to start new session:", err);
    return null;
  }
}, [selectedCourse, loadSessions]);








  useEffect(() => {
    const fetchStudents = async () => {
      if (selectedCourse && user?.role === 'professor') {
        try {
          const token = localStorage.getItem('token');
          const res = await api.get(`/courses/${selectedCourse.id}/students`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setEnrolledStudents(res.data);
        } catch (err) {
          console.error('Failed to fetch enrolled students:', err);
        }
      }
    };
    fetchStudents();
  }, [selectedCourse, user]);

  useEffect(() => {
    if (selectedCourse) {
      loadSessions();
      setMessages([]);
      setActiveSession(null);
      sessionIdRef.current = null; // 🧼 clean up any in-flight responses
      // startNewChat();
    }
  }, [selectedCourse, loadSessions, startNewChat]);  // ✅ now safe
  
  
  
  const fetchCourses = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await api.get(
        user?.role === 'professor' ? '/courses/my-courses' : '/courses/enrolled',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setMyCourses(res.data);
    } catch (err) {
      console.error("Failed to fetch courses", err);
    }
  };
  
  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await api.get(user?.role === 'professor' ? '/courses/my-courses' : '/courses/enrolled', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMyCourses(res.data);
      } catch (err) {
        console.error("Failed to fetch courses", err);
      }
    };
  
    if (user?.role === 'professor' || user?.role === 'student') {
      load();
    }
  }, [user]);
  
  
  useEffect(() => {
  const handleClickOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.course-options')) {
      setActiveMenuIndex(null);
    }
  };
  document.addEventListener('click', handleClickOutside);
  return () => document.removeEventListener('click', handleClickOutside);
}, []);



  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  type Message = {
    sender: 'user' | 'bot';
    text: string;
    chunks?: string[];
  };
  
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [newMessage, setNewMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [courseName, setCourseName] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseJoinCode, setCourseJoinCode] = useState('');

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedCourse) return;
  
    // ✅ Create new session if needed
    let session = activeSession;
    if (!session) {
      session = await startNewChat(newMessage);
      if (!session) {
        console.error("Failed to start a new chat session.");
        return;
      }
      setActiveSession(session);
    }
    sessionIdRef.current = session.id;
  
    const userMsg = { sender: 'user' as const, text: newMessage };
    const botPlaceholder = { sender: 'bot' as const, text: 'Thinking... Searching documents...', chunks: [] };

  
    setMessages((prev) => {
      const updated = [...prev, userMsg, botPlaceholder];
      typingIndexRef.current = updated.length - 1;
      return updated;
    });
  
    setNewMessage(''); // ✅ Clear input here only once
  
    let result = '';
    let chunks: string[] = [];
  
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:8000/courses/chat-sessions/${session.id}/message`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ question: newMessage }),
        }
      );
  
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (reader) {
        let done = false;
        let collectingChunks = false;
        let chunkBuffer = '';
  
        setMessages((prev) => {
          const updated = [...prev];
          updated[typingIndexRef.current] = { sender: 'bot', text: 'Generating response...' };
          return updated;
        });
  
        while (!done) {
          const { value, done: isDone } = await reader.read();
          done = isDone;
          const chunk = decoder.decode(value || new Uint8Array(), { stream: true });

          if (sessionIdRef.current !== session.id) {
            console.warn("Ignoring stale response: session has changed.");
            return;
          }
          
  
          if (chunk.includes('[[CHUNKS]]')) {
            collectingChunks = true;
            chunkBuffer = '';
            continue;
          }
          
          if (chunk.includes('[[/CHUNKS]]')) {
            collectingChunks = false;
            chunks = chunkBuffer
              .split('\n---')
              .map((c) => c.trim())
              .filter(Boolean);
            continue;
          }
          
          if (collectingChunks) {
            chunkBuffer += chunk;
            continue;
          }
          
  
          result += chunk;
          const currentResult = result; // 👈 safe copy

          setMessages((prev) => {
            const updated = [...prev];
            updated[typingIndexRef.current] = { sender: 'bot', text: currentResult };
            return updated;
          });
        }
  
        if (chunks.length > 0) {
          setMessages((prev) => {
            const updated = [...prev];
            if (updated[typingIndexRef.current]) {
              updated[typingIndexRef.current] = {
                ...updated[typingIndexRef.current],
                chunks,
              };
            }
            return updated;
          });
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev];
        updated[typingIndexRef.current] = {
          sender: 'bot',
          text: result || '⚠️ Error generating response.',
        };
        return updated;
      });
      console.error(err);
    }
  };
  
  
  
  
  

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  if (!user) return <p className="p-6">Loading...</p>;

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCourseCode('');
  };
  const handleSubmit = async () => {
    const token = localStorage.getItem('token');
    try {
      await api.post('/courses/join', { join_code: courseCode }, { headers: { Authorization: `Bearer ${token}` } });
  
      alert('Successfully joined the course!');
      setCourseCode('');
      setIsModalOpen(false);
      await fetchCourses(); // Refresh sidebar courses
    } catch (err) {
      alert('Invalid code or already enrolled.');
      console.error('Join course error:', err);
    }
  };
  

  return (
    <div className="min-h-screen bg-white relative ">
      {/* Hover Group for Sidebar */}
      <div className="fixed top-0 left-0 z-50">
        {/* ☰ Icon */}
        <button
        onClick={() => setSidebarOpen(true)}
        className="cursor-pointer text-3xl font-bold text-blue-600 p-4"
        title="Open Menu"
      >
        ☰
      </button>


        {/* Sidebar (hidden by default, shown on hover) */}
        <div className={`fixed top-0 left-0 h-full w-64 bg-white shadow-md border-r border-gray-200 transform transition-transform duration-300 ease-in-out z-50 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>

          <div className="flex items-center justify-center h-16 border-b border-gray-200">
          <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-4 text-gray-500 hover:text-black text-lg"
        >
          <X className="w-4 h-4" />
        </button>

            <span className="text-xl font-bold text-blue-600">TABot</span>
          </div>
          <nav className="flex-1">
            <ul className="space-y-2 p-2">
              {/* <li className="flex items-center space-x-2 hover:bg-blue-100 rounded-md px-2 py-2 cursor-pointer transition">
                <span className="text-lg">🏠</span>
                <span className="text-sm text-gray-700">Dashboard</span>
              </li> */}
              {/* <li className="flex items-center space-x-2 hover:bg-blue-100 rounded-md px-2 py-2 cursor-pointer transition">
                <span className="text-lg">📚</span>
                <span className="text-sm text-gray-700">Courses</span>
              </li> */}
              {user.role === 'professor' && (
                <li
                  onClick={() => setIsCreateModalOpen(true)}
                  className="flex items-center space-x-2 hover:bg-blue-100 rounded-md px-2 py-2 cursor-pointer transition"
                >
                  <span className="text-lg"></span>
                  <span className="text-sm text-gray-700">Create Course</span>
                </li>
              )}

              <li className="flex items-center justify-between px-2 py-2">
                <span className="text-sm font-semibold text-gray-600">Course</span>
                <button
                  onClick={openModal}
                  className="text-blue-600 font-bold text-lg hover:text-blue-800"
                  title="Join Course"
                >
                  <Plus className="w-4 h-4 mr-2 " />
                </button>
              </li>
              {myCourses.map((course: any, index: number) => (
  <li
    key={course.id}
    onClick={() => {
      if (selectedCourse?.id !== course.id) {
        setSelectedCourse(course);
        setIsCourseViewModalOpen(false);
        setMessages([]);
        setTimeout(() => {
          document.getElementById('chat-input')?.focus();
        }, 100);
      }
    }}
    
    className={`text-sm px-2 py-1 rounded flex items-center justify-between cursor-pointer transition ${
      selectedCourse?.id === course.id
        ? 'bg-blue-200 text-blue-900'
        : 'hover:bg-blue-100 text-gray-700'
    }`}
  >
    <span className="flex items-center gap-1">
      {selectedCourse?.id === course.id && <span>✅</span>}
      {course.title}
    </span>

    <div
      className="relative course-options"
      onClick={(e) => e.stopPropagation()} // Prevent dropdown from triggering li click
    >
      <button
        className="text-gray-500 hover:text-gray-800 px-2"
        onClick={() =>
          setActiveMenuIndex((prev) => (prev === index ? null : index))
        }
      >
        ⋯
      </button>

      {activeMenuIndex === index && (
        <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded shadow-md w-28 z-10">
          <button
            onClick={() => {
              setSelectedCourse(course);
              setIsCourseViewModalOpen(true);
              setActiveMenuIndex(null);
            }}
            className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100"
          >
            View
          </button>
        </div>
      )}
    </div>
  </li>
))}
            </ul>
          </nav>
          
          {/* Logout Button */}
          <div className="absolute bottom-4 left-2 w-60">
            <button
              onClick={() => {
                localStorage.removeItem('user');
                setUser(null);
                navigate('/login');
              }}
              className="flex items-center space-x-2 text-gray-700 hover:text-black px-2 py-2 rounded-md transition"
            >
              <span className="text-lg">⎋</span>
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>

      <JoinCourseModal
  isOpen={isModalOpen}
  code={courseCode}
  onClose={closeModal}
  onSubmit={handleSubmit}
  setCode={setCourseCode}
/>

<CreateCourseModal
  isOpen={isCreateModalOpen}
  courseName={courseName}
  courseDesc={courseDesc}
  courseJoinCode={courseJoinCode}
  setCourseName={setCourseName}
  setCourseDesc={setCourseDesc}
  setCourseJoinCode={setCourseJoinCode}
  onClose={() => setIsCreateModalOpen(false)}
  onCreate={async () => {
    try {
      const token = localStorage.getItem('token');
      await api.post('/courses/create', {
        title: courseName,
        description: courseDesc,
        join_code: courseJoinCode,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      alert('Course created successfully!');
      setIsCreateModalOpen(false);
      setCourseName('');
      setCourseDesc('');
      setCourseJoinCode('');
      await fetchCourses();
    } catch (err) {
      alert('Failed to create course.');
      console.error(err);
    }
  }}
/>

<CourseModal
  isOpen={isCourseEditModalOpen || isCourseViewModalOpen}
  course={
    selectedCourse
      ? {
          ...selectedCourse,
          enrolled_students: enrolledStudents,
          student_count: enrolledStudents.length,
        }
      : null
  }
  user={user}
  enrolledStudents={enrolledStudents}
  onClose={() => {
    setIsCourseEditModalOpen(false);
    setIsCourseViewModalOpen(false);
    setSelectedCourse(null);
  }}
  onDelete={() => setIsDeleteModalOpen(true)}
  onUpdate={async () => {
    try {
      const token = localStorage.getItem('token');
      await api.put(`/courses/${selectedCourse.id}`, {
        title: selectedCourse.title,
        description: selectedCourse.description,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert('Course updated!');
      setIsCourseEditModalOpen(false);
      setSelectedCourse(null);
      await fetchCourses();
    } catch (err) {
      alert('Update failed.');
      console.error(err);
    }
  }}
  setCourse={setSelectedCourse}
/>


<DeleteCourseModal
  isOpen={isDeleteModalOpen}
  course={selectedCourse}
  confirmCode={confirmCode}
  setConfirmCode={setConfirmCode}
  onClose={() => {
    setIsDeleteModalOpen(false);
    setConfirmCode('');
  }}
  onConfirm={async () => {
    try {
      const token = localStorage.getItem('token');
      await api.delete(`/courses/${selectedCourse.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert('Course deleted successfully!');
      setIsDeleteModalOpen(false);
      setIsCourseEditModalOpen(false);
      setSelectedCourse(null);
      setConfirmCode('');
      await fetchCourses();
    } catch (err) {
      alert('Failed to delete course.');
      console.error(err);
    }
  }}
/>

<SourceModal
  isOpen={!!ragChunks}
  onClose={() => setRagChunks(null)}
  chunks={ragChunks || []}
/>

<EditChatTitleModal
  isOpen={editTitleModalOpen}
  currentTitle={editingSession?.title || ''}
  sessionId={editingSession?.id}
  onClose={() => setEditTitleModalOpen(false)}
  onSubmit={async (newTitle) => {
    if (!editingSession) return;
    const token = localStorage.getItem('token');
    try {
      await api.put(`/courses/chat-sessions/${editingSession.id}/title`, {
        title: newTitle,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadSessions();
      setEditTitleModalOpen(false);
    } catch (err) {
      alert("Failed to update title.");
      console.error(err);
    }
  }}
/>


{/* Right Sidebar for Chat History */}
{rightSidebarOpen && (
  <div className="fixed top-0 right-0 h-full w-64 bg-white shadow-md border-l border-gray-200 z-50 transition-transform duration-300 ease-in-out">
    <div className="flex items-center justify-center h-16 border-b border-gray-200 relative px-4">
      <h3 className="text-md font-semibold text-blue-600">History</h3>
      <button
        onClick={() => setRightSidebarOpen(false)}
        className="absolute top-4 right-4 text-gray-500 hover:text-black text-lg"
        title="Close"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
    <div className="overflow-y-auto h-[calc(100%-4rem)] px-4 py-2">
      <ul className="space-y-2">
        {sessions.map((s) => (
          <li
            key={s.id}
            className={`p-2 rounded cursor-pointer text-sm hover:bg-blue-100 group ${
              activeSession?.id === s.id ? 'bg-blue-200 font-semibold' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                onClick={() => {
                  loadSessionMessages(s.id);
                  sessionIdRef.current = s.id;
                }}
                className="truncate max-w-[120px] cursor-pointer"
                title={s.title}
              >
                {s.title}
              </span>

              <div className="flex gap-1 items-center ml-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditTitle(s);
                  }}
                  title="Edit title"
                  className="text-blue-500 hover:text-blue-700"
                >
                  <Edit className="w-4 h-4" />
                </button>

                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const confirmDelete = window.confirm("Delete this chat?");
                    if (!confirmDelete) return;

                    const token = localStorage.getItem('token');
                    try {
                      await api.delete(`/courses/chat-sessions/${s.id}`, {
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      await loadSessions();

                      if (activeSession?.id === s.id) {
                        setActiveSession(null);
                        setMessages([]);
                      }
                    } catch (err) {
                      alert("Failed to delete session.");
                      console.error(err);
                    }
                  }}
                  title="Delete chat"
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </div>
)}

{/* // New Chat Button - always to the left of 📜 when sidebar is closed */}
<button
  onClick={() => {
    setActiveSession(null);
    setMessages([]);
    sessionIdRef.current = null;
  }}
  className={`fixed top-4 transition-all duration-300 z-50 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded shadow flex items-center ${
    rightSidebarOpen ? 'right-72' : 'right-28'
  }`}
  title="New Chat"
>
  <Plus className="w-4 h-4 mr-2" />
  New Chat
</button>


{/* // 📜 Toggle Sidebar Button */}
{!rightSidebarOpen && (
  <button
    onClick={() => setRightSidebarOpen(true)}
    className="fixed top-4 right-4 z-50 bg-blue-600 text-white px-3 py-2 rounded shadow hover:bg-blue-700 transition"
    title="Show History"
  >
    <History className="w-4 h-4 m-1" />
  </button>
)}


{/* Main Content: Chat Interface (compact) */}
{/* Main Content */}
{selectedCourse ? (
  <div className="flex items-center justify-center min-h-screen">
    <div className="flex flex-col justify-between w-full max-w-2xl max-h-[75vh] h-full bg-white border rounded-lg shadow-md p-4">
      
      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
      {messages
  .filter((msg): msg is Message => msg && typeof msg === 'object' && 'sender' in msg && 'text' in msg)
  .map((msg, index) => (
    <div
      key={index}
      className={`max-w-xs px-4 py-2 rounded-lg text-sm whitespace-pre-wrap break-words ${
        msg.sender === 'user'
          ? 'bg-blue-500 text-white self-end ml-auto'
          : 'bg-gray-200 text-gray-800 self-start mr-auto'
      }`}
    >
      {msg.text}
      {msg.sender === 'bot' && Array.isArray(msg.chunks) && msg.chunks?.length > 0 ? (
  <button
    onClick={() => setRagChunks(msg.chunks!)}
          className="mt-2 text-xs text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors duration-200 flex items-center gap-1"
        >
          <span className="underline">View Sources</span>
        </button>
      ): null}
    </div>
))}
        <div ref={chatEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          id="chat-input"
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 border border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          Send
        </button>
      </form>
    </div>
  </div>
) : (
  <div className="flex items-center justify-center min-h-screen">
    <p className="text-lg text-gray-500">Please select a course to start chatting.</p>
  </div>
)}

    </div>
  );
};

export default Dashboard;
