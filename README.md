# Obsidian Kanban Plugin

**The Kanban plugin is looking for new maintainers.** Interested? [Read more here.](https://github.com/mgmeyers/obsidian-kanban/blob/main/MAINTAINERS.md)

---

Create markdown-backed Kanban boards in [Obsidian](https://obsidian.md/)

## About this fork

**Kanban Expert** is a fork of [mgmeyers/obsidian-kanban](https://github.com/mgmeyers/obsidian-kanban) with some changes. All credit for the original plugin goes to its author and contributors. This fork uses a different plugin id (`obsidian-kanban-modal`), so it can be installed alongside the original.

Changes compared to the original:

- **Card modal**: clicking a card opens a modal to edit its title, date, description and comments (instead of inline editing).
- **Comments**: comments are stored as `> [!comment] <date>` callouts in the card's markdown, with a comment count shown on the card.
- **Date picker** in the modal, with due-date status (overdue / soon) on the card and in the modal.
- **Priority and label**: a leading `!`, `!!` or `!!!` sets the priority and a leading `[LABEL]` sets a label, both shown on the card.
- **Separate identity**: view type `kanban-modal` and frontmatter key `kanban-modal-plugin`.
