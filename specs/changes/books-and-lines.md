---
area: yearincode
---

# Change: books-and-lines

## Why
"About 656 novels" is abstract and inflated by thinking tokens, and lines of code came out lower than claude-wrapped's because they were counted from edit results. Users compare against claude-wrapped, so the line count should follow the same rule, and the words figure should be compared with a real book.

## Added

### Book comparison
WHEN the tokens slide is drawn THE SYSTEM SHALL show the words Claude wrote and compare them with one book from a fixed list of well-known books, chosen from the stats so the same stats always pick the same book.

### Lines from requested edits
THE SYSTEM SHALL count lines of code from the edits Claude requested: every line of a Write or NotebookEdit, and for Edit and MultiEdit the lines only in the new text as added and the lines only in the old text as removed, counting each tool call once.

## Clarifications
- Book word counts are common public estimates, rounded, and shown with "about" where words are shown.
- Also added: The Machine Stops, Animal Farm, Candide, A Canticle for Leibowitz, To Kill a Mockingbird, Wool, Jane Eyre and the Foundation trilogy. Asimov's Profession and The Feeling of Power and Radishchev's Journey from St Petersburg to Moscow were left out because no word counts were found.
- Brandon Sanderson's Stormlight Archive books were added from Coppermind and Wikipedia figures. Neal Asher was left out because no published word counts were found, only page counts that vary by edition.
- Prompt counts stay as they are; only lines of code follow claude-wrapped's rule.
