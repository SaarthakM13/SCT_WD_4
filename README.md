# FocusFlow - Premium Task Management

A premium, dark-themed task management application featuring category lists organization, due dates, overdue alert monitors, inline task edits, and local progress tracking. Built as part of Task 04 of the Web Development track.

## Features

- **Sidebar Categories Layout**: Organize tasks into work, personal, or shopping lists. Contestants can create custom lists, with active task counters updating in real-time.
- **Due Date and Time Controls**: Set high-precision due dates and times. Tasks that are past their deadline automatically display a glowing red "Overdue" status badge.
- **Dynamic Progress Tracker**: Displays task completions using visual progress meters that recalculate percentage values and animate glowing loading bars.
- **Sorting & Filtering Options**:
  - **Filters**: Quickly toggle views between All, Active, and Completed tasks.
  - **Sorting**: Reorder tasks dynamically by Date Created, Due Date, or Alphabetical order.
- **Inline Editing Form**: Double-click or select edit on any row to expand a customized configuration panel inline. Edit names, lists, dates, and times directly in the list feed.
- **Custom Checkboxes**: Sleek, vector checkmarks that strike through completed tasks and lower row opacity.
- **Web Audio Sound Cues**: Produces synthesizer auditory feedback:
  - Add task: High frequency ping.
  - Complete task: Pleasant double-tone chime scale.
  - Delete task: Warning sweep.
  - Save edit: Clean confirm chime.
  - Sound effects can be toggled off directly from the sidebar.
- **LocalStorage Synchronization**: Tasks, custom lists, sound preferences, and active filters are cached locally across page reloads.

## File Structure

```text
├── index.html   # Main layout structure (sidebar and main feed)
├── styles.css   # Dark theme rules, responsive layouts, and animations
├── script.js    # Task models, LocalStorage controllers, and Audio synths
└── README.md    # Documentation and running guidelines
```

## Running Locally

To view the application locally, open index.html directly in any web browser, or serve the directory using a static server:

### Option 1: Node.js (npx)
```bash
npx serve .
```

### Option 2: Python
```bash
python -m http.server 8000
```
