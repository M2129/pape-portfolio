import css from '../assets/icons/css.svg'
import docker from '../assets/icons/docker.svg'
import figma from '../assets/icons/figma.svg'
import git from '../assets/icons/git.svg'
import github from '../assets/icons/github.svg'
import html5 from '../assets/icons/html5.svg'
import javascript from '../assets/icons/javascript.svg'
import laravel from '../assets/icons/laravel.svg'
import mysql from '../assets/icons/mysql.svg'
import node from '../assets/icons/nodedotjs.svg'
import php from '../assets/icons/php.svg'
import postgresql from '../assets/icons/postgresql.svg'
import react from '../assets/icons/react.svg'
import sqlite from '../assets/icons/sqlite.svg'
import typescript from '../assets/icons/typescript.svg'
import vscode from '../assets/icons/vscode.svg'
import vue from '../assets/icons/vuedotjs.svg'

// Pour signaler une technologie en cours d'apprentissage, ajouter `status: 'learning'`.
// Aucun niveau de maîtrise n'est affiché.
export const skillCategories = [
  {
    id: 'frontend',
    title: 'Frontend',
    items: [
      { name: 'HTML5', icon: html5 },
      { name: 'CSS3', icon: css },
      { name: 'JavaScript', icon: javascript },
      { name: 'React', icon: react },
      { name: 'Vue.js', icon: vue, status: 'learning' },
    ],
  },
  {
    id: 'backend',
    title: 'Backend',
    items: [
      { name: 'PHP', icon: php },
      { name: 'Laravel', icon: laravel },
      { name: 'Node.js', icon: node },
      { name: 'TypeScript', icon: typescript, status: 'learning' },
    ],
  },
  {
    id: 'databases',
    title: 'Bases de données',
    items: [
      { name: 'MySQL', icon: mysql },
      { name: 'SQLite', icon: sqlite },
      { name: 'PostgreSQL', icon: postgresql },
    ],
  },
  {
    id: 'tools',
    title: 'Outils',
    items: [
      { name: 'Git', icon: git },
      { name: 'GitHub', icon: github },
      { name: 'Docker', icon: docker },
      { name: 'VS Code', icon: vscode },
      { name: 'Figma', icon: figma },
    ],
  },
]
