import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api";

export default function App() {
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("todo_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    fetch(`${API_URL}/todos?user_id=${user.id}`)
      .then((response) => response.json())
      .then((data) => setTodos(data.todos || []))
      .catch(() => setMessage("مش قادر أوصل للسيرفر. شغل Flask الأول."));
  }, [user]);

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "حصل خطأ غير متوقع.");
    }

    return data;
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const path = mode === "login" ? "/login" : "/register";
      const data = await request(path, {
        method: "POST",
        body: JSON.stringify(authForm),
      });

      localStorage.setItem("todo_user", JSON.stringify(data.user));
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async (event) => {
    event.preventDefault();

    if (!newTodo.trim()) {
      return;
    }

    try {
      const data = await request("/todos", {
        method: "POST",
        body: JSON.stringify({ user_id: user.id, title: newTodo }),
      });

      setTodos((currentTodos) => [data.todo, ...currentTodos]);
      setNewTodo("");
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const toggleTodo = async (todo) => {
    try {
      const data = await request(`/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ user_id: user.id, completed: !todo.completed }),
      });

      setTodos((currentTodos) =>
        currentTodos.map((item) => (item.id === todo.id ? data.todo : item)),
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteTodo = async (todoId) => {
    try {
      await request(`/todos/${todoId}?user_id=${user.id}`, { method: "DELETE" });
      setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== todoId));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const logout = () => {
    localStorage.removeItem("todo_user");
    setUser(null);
    setTodos([]);
  };

  const completedCount = todos.filter((todo) => todo.completed).length;

  if (!user) {
    return (
      <main className="min-h-dvh overflow-x-hidden bg-[#f7efe5] px-3 py-4 text-slate-800 sm:px-6 sm:py-8">
        <section className="mx-auto grid w-full max-w-md items-stretch gap-4 sm:gap-6 lg:max-w-5xl lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-8">
          <div className="rounded-2xl bg-[#d8eadf] p-4 shadow-lg shadow-[#b9cfc1]/30 sm:rounded-[2rem] sm:p-8 sm:shadow-xl sm:shadow-[#b9cfc1]/40">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#557766] sm:mb-4 sm:text-sm sm:tracking-[0.3em]">
              Simple Todo
            </p>
            <h1 className="text-3xl font-black leading-snug text-[#1f3d35] sm:text-4xl md:text-6xl md:leading-tight">
              نظم يومك بهدوء ومن غير دوشة.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#49665d] sm:mt-5 sm:text-lg sm:leading-8">
              تطبيق صغير بـ React و Tailwind و Flask و SQLite. سجل دخولك، ضيف مهامك،
              وخلّي اليوم يمشي بخط واضح.
            </p>
          </div>

          <form
            onSubmit={handleAuth}
            className="w-full rounded-2xl bg-white/90 p-4 shadow-xl shadow-[#d9c8b7]/40 backdrop-blur sm:rounded-[2rem] sm:p-6 sm:shadow-2xl sm:shadow-[#d9c8b7]/50"
          >
            <div className="mb-5 grid grid-cols-2 rounded-2xl bg-[#f1e7db] p-1 sm:mb-6 sm:rounded-full">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`min-h-11 rounded-xl px-2 text-sm font-bold transition sm:rounded-full sm:px-4 sm:text-base ${
                  mode === "login" ? "bg-[#315c4f] text-white" : "text-[#557766]"
                }`}
              >
                تسجيل دخول
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`min-h-11 rounded-xl px-2 text-sm font-bold transition sm:rounded-full sm:px-4 sm:text-base ${
                  mode === "register" ? "bg-[#315c4f] text-white" : "text-[#557766]"
                }`}
              >
                حساب جديد
              </button>
            </div>

            {mode === "register" && (
              <label className="mb-3 block sm:mb-4">
                <span className="mb-1 block text-sm font-bold text-slate-700 sm:mb-2 sm:text-base">الاسم</span>
                <input
                  value={authForm.name}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, name: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#eadcca] bg-[#fffaf3] px-3 py-3 text-base outline-none ring-[#9fbfac] focus:ring-4 sm:rounded-2xl sm:px-4"
                  placeholder="اكتب اسمك"
                />
              </label>
            )}

            <label className="mb-3 block sm:mb-4">
              <span className="mb-1 block text-sm font-bold text-slate-700 sm:mb-2 sm:text-base">الإيميل</span>
              <input
                type="email"
                value={authForm.email}
                onChange={(event) =>
                  setAuthForm({ ...authForm, email: event.target.value })
                }
                className="w-full rounded-xl border border-[#eadcca] bg-[#fffaf3] px-3 py-3 text-base outline-none ring-[#9fbfac] focus:ring-4 sm:rounded-2xl sm:px-4"
                placeholder="name@example.com"
              />
            </label>

            <label className="mb-4 block sm:mb-6">
              <span className="mb-1 block text-sm font-bold text-slate-700 sm:mb-2 sm:text-base">كلمة السر</span>
              <input
                type="password"
                value={authForm.password}
                onChange={(event) =>
                  setAuthForm({ ...authForm, password: event.target.value })
                }
                className="w-full rounded-xl border border-[#eadcca] bg-[#fffaf3] px-3 py-3 text-base outline-none ring-[#9fbfac] focus:ring-4 sm:rounded-2xl sm:px-4"
                placeholder="6 حروف على الأقل"
              />
            </label>

            {message && (
              <p className="mb-4 break-words rounded-xl bg-[#ffe5df] px-3 py-3 text-sm font-bold text-[#9a4637] sm:rounded-2xl sm:px-4 sm:text-base">
                {message}
              </p>
            )}

            <button
              disabled={loading}
              className="min-h-12 w-full rounded-xl bg-[#315c4f] px-5 py-3 text-base font-black text-white transition hover:bg-[#24463c] disabled:cursor-not-allowed disabled:opacity-60 sm:rounded-2xl sm:py-4 sm:text-lg"
            >
              {loading ? "استنى لحظة..." : mode === "login" ? "دخول" : "إنشاء الحساب"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-[#f7efe5] px-3 py-4 text-slate-800 sm:px-6 sm:py-8">
      <section className="mx-auto w-full max-w-4xl">
        <header className="mb-4 flex flex-col gap-4 rounded-2xl bg-[#315c4f] p-4 text-white shadow-lg shadow-[#cbbca8]/40 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:rounded-[2rem] sm:p-6 sm:shadow-xl sm:shadow-[#cbbca8]/50">
          <div className="min-w-0">
            <p className="break-words text-sm font-bold text-[#cbe2d3]">أهلا يا {user.name}</p>
            <h1 className="mt-1 break-words text-2xl font-black sm:text-3xl">قائمة مهامك</h1>
          </div>
          <button
            onClick={logout}
            className="min-h-11 w-full rounded-xl bg-white/15 px-5 py-2 font-bold transition hover:bg-white/25 sm:w-auto sm:rounded-full"
          >
            خروج
          </button>
        </header>

        <div className="mb-4 grid grid-cols-3 gap-2 sm:mb-6 sm:gap-4">
          <div className="rounded-2xl bg-white p-3 text-center shadow-md shadow-[#e2d3c2]/40 sm:rounded-3xl sm:p-5 sm:shadow-lg sm:shadow-[#e2d3c2]/50">
            <p className="text-[11px] font-bold leading-4 text-slate-500 sm:text-sm">كل المهام</p>
            <strong className="block text-2xl text-[#315c4f] sm:text-3xl">{todos.length}</strong>
          </div>
          <div className="rounded-2xl bg-white p-3 text-center shadow-md shadow-[#e2d3c2]/40 sm:rounded-3xl sm:p-5 sm:shadow-lg sm:shadow-[#e2d3c2]/50">
            <p className="text-[11px] font-bold leading-4 text-slate-500 sm:text-sm">المكتملة</p>
            <strong className="block text-2xl text-[#6b8f71] sm:text-3xl">{completedCount}</strong>
          </div>
          <div className="rounded-2xl bg-white p-3 text-center shadow-md shadow-[#e2d3c2]/40 sm:rounded-3xl sm:p-5 sm:shadow-lg sm:shadow-[#e2d3c2]/50">
            <p className="text-[11px] font-bold leading-4 text-slate-500 sm:text-sm">المتبقية</p>
            <strong className="block text-2xl text-[#c1785b] sm:text-3xl">
              {todos.length - completedCount}
            </strong>
          </div>
        </div>

        <form
          onSubmit={addTodo}
          className="mb-4 flex gap-2 rounded-2xl bg-white p-2 shadow-lg shadow-[#e2d3c2]/40 sm:mb-6 sm:gap-3 sm:rounded-3xl sm:p-3 sm:shadow-xl sm:shadow-[#e2d3c2]/50"
        >
          <input
            value={newTodo}
            onChange={(event) => setNewTodo(event.target.value)}
            className="min-w-0 flex-1 rounded-xl bg-[#fffaf3] px-3 py-3 text-base outline-none ring-[#9fbfac] focus:ring-4 sm:rounded-2xl sm:px-4 sm:text-lg"
            placeholder="اكتب مهمة جديدة..."
          />
          <button className="shrink-0 rounded-xl bg-[#315c4f] px-4 py-3 text-sm font-black text-white transition hover:bg-[#24463c] sm:rounded-2xl sm:px-6 sm:text-base">
            إضافة
          </button>
        </form>

        {message && (
          <p className="mb-4 break-words rounded-xl bg-[#ffe5df] px-3 py-3 text-sm font-bold text-[#9a4637] sm:rounded-2xl sm:px-4 sm:text-base">
            {message}
          </p>
        )}

        <div className="space-y-2 sm:space-y-3">
          {todos.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center shadow-md shadow-[#e2d3c2]/40 sm:rounded-[2rem] sm:p-10 sm:shadow-lg sm:shadow-[#e2d3c2]/50">
              <p className="text-lg font-black text-[#315c4f] sm:text-xl">لسه مفيش مهام.</p>
              <p className="mt-2 text-sm text-slate-500 sm:text-base">ضيف أول مهمة وخلي العجلة تلف.</p>
            </div>
          ) : (
            todos.map((todo) => (
              <article
                key={todo.id}
                className="flex items-start gap-3 rounded-2xl bg-white p-3 shadow-md shadow-[#e2d3c2]/30 sm:items-center sm:rounded-3xl sm:p-4 sm:shadow-lg sm:shadow-[#e2d3c2]/40"
              >
                <button
                  onClick={() => toggleTodo(todo)}
                  className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 font-black sm:mt-0 ${
                    todo.completed
                      ? "border-[#6b8f71] bg-[#6b8f71] text-white"
                      : "border-[#c8b7a2] text-transparent"
                  }`}
                >
                  ✓
                </button>
                <p
                  className={`min-w-0 flex-1 break-words pt-1 text-base font-bold sm:pt-0 sm:text-lg ${
                    todo.completed ? "text-slate-400 line-through" : "text-slate-800"
                  }`}
                >
                  {todo.title}
                </p>
                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="shrink-0 rounded-xl bg-[#fff0eb] px-3 py-2 text-sm font-bold text-[#b55c48] transition hover:bg-[#ffe1d8] sm:rounded-full sm:px-4 sm:text-base"
                >
                  حذف
                </button>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
