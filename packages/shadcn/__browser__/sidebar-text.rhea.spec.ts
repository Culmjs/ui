import { longNames, sidebarText, sidebarTextDialog } from './sidebar-text.ts'

// Colour, size, weight and line height of every text, placeholder and icon of the seven built sidebar screens against shadcn's pages, in rhea (sidebar-text.ts).
sidebarText('rhea', ['shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-04', 'shadcn.sidebar-14', 'shadcn.sidebar-09', 'shadcn.sidebar-16', 'shadcn.sidebar-10', 'shadcn.sidebar-11'], longNames('Fitness Tracker & Workout Routines', 'Personal Life Management'))

// sidebar-13 (a sidebar in a dialog): the page and the open dialog.
sidebarTextDialog('rhea')
