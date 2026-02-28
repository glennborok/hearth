"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { Plus, CheckCircle2, Circle } from "lucide-react";

const CATEGORIES = [
  "Venue", "Catering", "Flowers", "Photography", "Music",
  "Dress & Attire", "Invitations", "Transportation", "Accommodation", "Legal", "Other"
];

export default function ChecklistPage() {
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Other");
  const [showForm, setShowForm] = useState(false);

  const utils = api.useUtils();
  const { data: todos = [], isLoading } = api.wedding.getTodos.useQuery();

  const createTodo = api.wedding.createTodo.useMutation({
    onSuccess: () => {
      void utils.wedding.getTodos.invalidate();
      setNewTitle("");
      setShowForm(false);
    },
  });

  const toggleTodo = api.wedding.toggleTodo.useMutation({
    onSuccess: () => void utils.wedding.getTodos.invalidate(),
  });

  const deleteTodo = api.wedding.deleteTodo.useMutation({
    onSuccess: () => void utils.wedding.getTodos.invalidate(),
  });

  const grouped = todos.reduce<Record<string, typeof todos>>((acc, todo) => {
    if (!acc[todo.category]) acc[todo.category] = [];
    acc[todo.category]!.push(todo);
    return acc;
  }, {});

  const completed = todos.filter((t) => t.completedAt).length;
  const total = todos.length;

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Checklist" subtitle={`${completed} of ${total} done`} />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-2xl mx-auto space-y-4"
        >
          {/* Progress bar */}
          {total > 0 && (
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm px-5 py-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-zinc-900">Progress</span>
                <span className="text-sm text-zinc-500">{Math.round((completed / total) * 100)}%</span>
              </div>
              <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-900 rounded-full transition-all"
                  style={{ width: `${(completed / total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Add form */}
          {showForm ? (
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-4 space-y-3">
              <input
                autoFocus
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Task title…"
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newTitle.trim()) {
                    createTodo.mutate({ title: newTitle.trim(), category: newCategory });
                  }
                  if (e.key === "Escape") setShowForm(false);
                }}
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (newTitle.trim()) createTodo.mutate({ title: newTitle.trim(), category: newCategory });
                  }}
                  disabled={!newTitle.trim() || createTodo.isPending}
                  className="flex-1 h-9 bg-zinc-900 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition"
                >
                  Add task
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="flex-1 h-9 border border-zinc-200 text-zinc-600 text-sm rounded-xl hover:bg-zinc-50 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowForm(true)}
              className="w-full flex items-center gap-2 px-4 py-3 bg-white rounded-xl border border-zinc-200 shadow-sm text-sm text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition"
            >
              <Plus className="h-4 w-4" />
              Add a task
            </button>
          )}

          {/* Todos grouped by category */}
          {isLoading ? (
            <div className="text-center py-8 text-sm text-zinc-400">Loading…</div>
          ) : (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category} className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-zinc-100">
                  <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                    {category}
                  </h3>
                </div>
                <div className="divide-y divide-zinc-50">
                  {items.map((todo) => (
                    <div key={todo.id} className="flex items-center gap-3 px-5 py-3 group">
                      <button
                        onClick={() => toggleTodo.mutate({ id: todo.id })}
                        className="shrink-0 text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        {todo.completedAt ? (
                          <CheckCircle2 className="h-5 w-5 text-zinc-900" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          todo.completedAt ? "line-through text-zinc-400" : "text-zinc-900"
                        }`}
                      >
                        {todo.title}
                      </span>
                      <button
                        onClick={() => deleteTodo.mutate({ id: todo.id })}
                        className="opacity-0 group-hover:opacity-100 text-xs text-zinc-400 hover:text-red-500 transition"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          {todos.length === 0 && !isLoading && (
            <div className="text-center py-12 text-sm text-zinc-400">
              No tasks yet. Add your first checklist item.
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
