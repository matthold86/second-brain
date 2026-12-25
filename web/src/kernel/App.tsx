import { NavLink, Route, Routes } from "react-router-dom";
import { GroceryPage } from "../modules/grocery/GroceryPage";
import { HabitsPage } from "../modules/habits/HabitsPage";
import { MealsPage } from "../modules/meals/MealsPage";
import { TasksPage } from "../modules/tasks/TasksPage";
import { PlaceholderPage } from "./PlaceholderPage";
import { ReviewPage } from "./ReviewPage";
import { TodayPage } from "./TodayPage";

const links = [
  { to: "/", label: "Today" },
  { to: "/week", label: "Week" },
  { to: "/habits", label: "Habits" },
  { to: "/meals", label: "Meals" },
  { to: "/grocery", label: "Grocery" },
  { to: "/tasks", label: "Tasks" },
  { to: "/fitness", label: "Fitness" },
  { to: "/reading", label: "Reading" },
  { to: "/review", label: "Survey" },
];

export function App() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <p className="eyebrow">Second Brain</p>
          <strong>Day OS</strong>
        </div>
        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="content">
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route
            path="/week"
            element={
              <PlaceholderPage
                title="Week"
                body="Meal and run planning will live here."
              />
            }
          />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/meals" element={<MealsPage />} />
          <Route path="/grocery" element={<GroceryPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route
            path="/fitness"
            element={
              <PlaceholderPage
                title="Fitness"
                body="Run routes and the week's planned runs will live here."
              />
            }
          />
          <Route
            path="/reading"
            element={
              <PlaceholderPage
                title="Reading"
                body="The current book and finished bookshelf will live here."
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}
