export interface Project {
  id: string;
  name: string;
  description: string;
  extensions: string;
  thumbnailUrl: string;
  sb3DataUrl: string;
  sb3FileName: string;
  likes: number;
  likedByUser: boolean;
  createdAt: number;
}

const STORAGE_KEY = "cattymod_projects";
const LIKES_KEY = "cattymod_likes";

const DEFAULT_THUMBNAIL = "https://static.wikia.nocookie.net/zgamerguys/images/c/cb/Scratch_Default_Profile.png/revision/latest/thumbnail/width/360/height/360?cb=20230303174158";

export function getProjects(): Project[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const projects: Project[] = JSON.parse(raw);
  const likedSet = getLikedSet();
  return projects.map((p) => ({ ...p, likedByUser: likedSet.has(p.id) }));
}

export function addProject(data: {
  name: string;
  description: string;
  extensions: string;
  thumbnailDataUrl: string | null;
  sb3DataUrl: string;
  sb3FileName: string;
}): void {
  const projects = getProjects();
  const project: Project = {
    id: crypto.randomUUID(),
    name: data.name,
    description: data.description,
    extensions: data.extensions,
    thumbnailUrl: data.thumbnailDataUrl || DEFAULT_THUMBNAIL,
    sb3DataUrl: data.sb3DataUrl,
    sb3FileName: data.sb3FileName,
    likes: 0,
    likedByUser: false,
    createdAt: Date.now(),
  };
  projects.unshift(project);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

function getLikedSet(): Set<string> {
  const raw = localStorage.getItem(LIKES_KEY);
  if (!raw) return new Set();
  return new Set(JSON.parse(raw));
}

function saveLikedSet(s: Set<string>) {
  localStorage.setItem(LIKES_KEY, JSON.stringify([...s]));
}

export function toggleLike(id: string): Project[] {
  const likedSet = getLikedSet();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const projects: Project[] = JSON.parse(raw);
  const project = projects.find((p) => p.id === id);
  if (!project) return getProjects();

  if (likedSet.has(id)) {
    likedSet.delete(id);
    project.likes = Math.max(0, project.likes - 1);
  } else {
    likedSet.add(id);
    project.likes += 1;
  }
  saveLikedSet(likedSet);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return getProjects();
}
