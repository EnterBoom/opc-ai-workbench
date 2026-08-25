import { taskProgress } from "./opc.mjs";

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  return new Date(`${key}T12:00:00`);
}

export function buildProjectTimeline(projects, tasks, dependencies = [], length = 30, referenceDate = new Date()) {
  const todayDate = new Date(referenceDate);
  todayDate.setHours(12, 0, 0, 0);
  const startDate = new Date(todayDate);
  startDate.setDate(startDate.getDate() - 3);
  const days = Array.from({ length }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);
    return {
      key: dateKey(date),
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      isToday: dateKey(date) === dateKey(todayDate)
    };
  });
  const offset = (key) =>
    Math.round((dateFromKey(key).getTime() - startDate.getTime()) / 86400000);
  const clamp = (value) => Math.max(0, Math.min(days.length - 1, value));
  return {
    days,
    todayIndex: 3,
    rows: projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === "done").length;
      const start = clamp(offset(project.startDate || project.createdAt.slice(0, 10)));
      const end = project.deadline ? clamp(offset(project.deadline)) : days.length - 1;
      return {
        project,
        tasks: projectTasks,
        progress: projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0,
        start,
        end: Math.max(start, end),
        overdue: Boolean(
          project.deadline &&
            project.deadline < dateKey(todayDate) &&
            project.status !== "done"
        ),
        taskBars: projectTasks.flatMap((task) => {
          const taskStart = task.startDate || task.endDate || task.dueAt;
          const taskEnd = task.endDate || task.dueAt || task.startDate;
          if (!taskStart || !taskEnd) return [];
          return [{
            task,
            start: clamp(offset(taskStart)),
            end: clamp(offset(taskEnd)),
            progress: taskProgress(task).checklistTotal ? Math.round((taskProgress(task).checklistDone / taskProgress(task).checklistTotal) * 100) : task.status === "done" ? 100 : 0,
            conflicts: dependencies.filter((item) => item.conflict && (item.predecessorTaskId === task.id || item.successorTaskId === task.id))
          }];
        }),
        nodes: days.flatMap((day, column) => {
          const exactTasks = projectTasks.filter((task) => task.dueAt === day.key);
          const nodeTasks = day.isToday
            ? projectTasks.filter((task) => task.dueAt && task.dueAt <= day.key)
            : exactTasks;
          if (!day.isToday && !exactTasks.length) return [];
          return [{
            key: day.key,
            label: day.label,
            isToday: day.isToday,
            column,
            tasks: nodeTasks,
            overdue: nodeTasks.some((task) => task.dueAt < dateKey(todayDate) && task.status !== "done"),
            done: Boolean(nodeTasks.length && nodeTasks.every((task) => task.status === "done"))
          }];
        })
      };
    })
  };
}
