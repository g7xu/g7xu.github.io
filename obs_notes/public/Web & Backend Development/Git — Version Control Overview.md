**Summary**: Git basics — commits, the three stages, HEAD, essential commands, branching, merge vs. rebase, and conflict resolution.

**Last updated**: 2026-12-25

---


Git is a **change-tracking system** — a form of **Version Control (Source Control)**.
It tracks modifications, stores history, and manages collaboration. It works best on text, where changes can be compared and merged **line by line**; binary files are stored, but cannot be merged that way.

---

# Core Advantages

- **Tracking Changes** — view detailed logs of what changed and why  
- **Revert & Recovery** — restore previous versions easily  
- **Team Collaboration** — multiple developers can work in parallel  
- **Backup** — remote repositories keep extra copies of your work  

---

# Commit

A **commit** is a snapshot of your entire project at a specific moment.

Each commit includes:

- **Identifier** — unique SHA-1 ID  
- **Message** — description of the change  
- **Metadata** — author, timestamp, parent commit(s)

The parent links turn history into a graph. A **branch** is only a movable name for one commit, which is why creating one is instant and why committing just moves the name forward:

```
A ← B ← C        main
     ↖
       D ← E     feature  ← HEAD
```

---

# Three Working Stages

- **Working Directory** — your actual project files  
- **Staging Area (Index)** — where changes are prepared  
- **Repository** — the official stored history (committed state)

---

# HEAD Pointer

**HEAD** marks where you are. It normally points to the *current branch*, which points to its latest commit.

Checking out a commit directly gives a **detached HEAD**: HEAD holds the commit itself, so new commits belong to no branch. Run `git switch -c <name>` to keep them.

---

# Version Control Implementation

## Repository

- Stores all files and their entire history  
- Tracks file states  
- Contains complete project metadata  

## Distributed System

Every developer has a **full copy** of the repository.

- No central server required  
- Works offline  
- Full commit history is shared

---

# Essential Git Commands

---

## Repository Management

```bash
git init                      # Initialize a new repository
git status                    # Show current branch, staged changes, and unstaged changes
```

---

## Basic Workflow

```bash
git add .                     # Stage all changes in this directory, including new files
git add <file>                # Stage specific file
git commit -m "message"       # Commit staged changes
git diff                      # Show unstaged changes
git diff --staged             # Show staged changes
```

---

## History & Logging

```bash
git log                       # Full commit history
git log --graph               # Visual branch diagram
git log --oneline             # One-line-per-commit view
git log --all                 # Logs from all branches
git reflog                    # Shows every HEAD movement (great for recovery)
```

---

## Undoing Changes

```bash
git revert <commit>           # Safe: creates a commit that undoes another
git reset <commit>            # Moves the branch; avoid on shared commits
```

### Reset Modes

- **--soft** → Move HEAD only, keep changes staged  
- **--mixed** (default) → Move HEAD, unstage changes  
- **--hard** → Move HEAD and discard uncommitted changes to tracked files. Those are gone; commits left behind can still be found with `git reflog`  

---

## File Recovery

```bash
git restore <file>            # Discard working directory changes
git restore --staged <file>   # Unstage a file
```

---

## Branch Operations

```bash
git branch                    # List local branches
git branch -a                 # List local + remote branches
git checkout -b <name>        # Create and switch to new branch
git switch <branch>           # Modern branch switching
git checkout <branch>         # Traditional branch switching
git branch -d <branch>        # Delete merged branch
git merge <branch>            # Merge branch into current
```

---

## Stashing Changes

```bash
git stash                     # Save uncommitted changes to tracked files (-u adds untracked)
git stash list                # View saved stashes
git stash push -m "message"   # Save stash with description
git stash pop                 # Apply & remove latest stash
git stash apply               # Apply stash without removing
```

---

## Remote Operations

```bash
git push -u origin main       # Push commits to remote (+ set upstream)
git pull                      # Fetch + merge remote updates
git fetch                     # Fetch without merging
```

---

# Branch Naming Conventions

Use consistent prefixes:

- `feature/<description>`  
- `bugfix/<issue>`  
- `hotfix/<critical-fix>`

Reference: https://conventional-branch.github.io/

---

# Solving Merge Conflicts

A merge conflict occurs when **two commits modify the same part of a file**.

Steps:

1. Open conflict file  
2. Manually resolve  
3. Stage the file  
4. Commit the merge resolution  

---

# Git Rebase vs Merge

### **Merge**

- Combines histories  
- Creates a *merge commit*, unless the current branch has no new commits of its own: then Git just moves it forward (*fast-forward*)  
- Keeps branching timeline intact  
- Best for shared/public branches (safe)

### **Rebase**

- Rewrites history by replaying commits on a new base, which gives them new IDs  
- Produces a cleaner, linear history  
- Best for local work before pushing

