# Airport HRI Lab: status of the academic research

Handover summary for ChatGPT. Date: 1 December 2026. Prepared by Claude Chat, which handles the academic research, bibliographic validation and the technique sheets.

## Files that accompany this summary

| File | What it contains |
|---|---|
| `Registro_de_fuentes_Airport_HRI_Lab.xlsx` | 33 sources with their verification status, a sheet that cross-references the 15 techniques with their sources, and a legend of statuses |
| `Plantilla_ficha_tecnica_usabilidad.md` | The 12 fields of the assignment, normalized values, a blank technique sheet and a checklist |
| `AIRPORT_HRI_LAB_CONTEXTO.md` | Context for Claude Code: academic objective, documented facts about the robot and 15 experimental requirements |

## The professor's assignment

- Part 1: technique sheets for usability techniques with 12 fields, classified as Inspection, Inquiry or Test, with bibliographic references that include pages.
- Part 2: ten techniques applied to the evaluation of a robot, justifying each choice by the information it is expected to yield.
- The professor warns against the excessive use of AI and recommends Rubin and Chisnell (2008).

## Decisions already made

- Robot: the new-generation guide and patrol robot of Incheon Airport, in service since May 2026.
- Prototype: Airport HRI Lab, on a representative 3D reconstruction of a section of Terminal 4 at Madrid-Barajas.
- Rules: no references, pages, technical characteristics or results are invented. The real robot, the evaluation proposals and the prototype are always kept separate.

## Status of the pages

No page can go into a final technique sheet yet. The ones Claude has found are marked "Located", and the reading by a person is still missing.

| Status | Sources | Which ones |
|---|---|---|
| Located (Claude opened the PDF and found the content) | 5 | The two UOC modules, Ivory and Hearst (2001), Bartneck et al. (2nd ed., 2024), Clarkson and Arkin (2007) |
| Index (range taken from an index or record) | 7 | Rubin and Chisnell, Steinfeld, Riek, Brooke, RoSAS, USUS, Joosse and Evers |
| Pending | 16 | ACM originals, books and ISO standards |
| Web without pages | 5 | Usability BoK and the four robot sources |

## Findings that affect the plan

- Rubin and Chisnell is indispensable. The Wizard of Oz and the retrospective test do not appear in the UOC modules, and technique sheets 5, 8, 10, 13 and 15 depend on the book. The PDF is missing.
- The simulator has located bibliographic support: Bartneck et al. (2024) cover the Wizard of Oz on p. 182 and real versus simulated interaction on p. 183.
- The interview has no primary source assigned.
- The pluralistic walkthrough does not appear under that name in the UOC module. It must be confirmed that its subsection 2.4.2 (p. 46) describes that technique.
- Three references remained unverified: Bias (1994), Dahlbäck et al. (1993) and the book by Beyer and Holtzblatt (1998).
- ACM blocks automatic downloads. Riek, Kelley and Nielsen and Molich have to be downloaded by hand.

## What is known about the real robot

- 31 robots of three types announced on 18 May 2026; 19 are guide and patrol robots (9 in Terminal 1 and 10 in Terminal 2).
- Voice conversation with generative AI; buttons in Korean, English, Chinese and Japanese; by voice, French and Spanish are added.
- It escorts the passenger, takes photos with augmented reality and switches to patrol mode in emergencies.
- There is no verified commercial model name. The press still uses «AirStar» for the guide robots.
- Manufacturer, sensors, dimensions, speed and language model are not published.
- The airport's original press release has not been located; the data come from press coverage that reproduces it and from a presentation by the operator.

## Points to cross-check

1. **Hypothetical scenario.** The real robot operates in Incheon, not in Barajas. The context for Claude Code treats it as a hypothetical deployment and asks for a permanent on-screen notice. The experimental design should assume the same.
2. **UCD stages.** In the template they are written from memory according to ISO 9241-210. They must be checked against the standard or replaced by those of the class slides.
3. **Think-aloud.** It clashes with a robot that listens for voice commands. The proposal is to use co-discovery and retrospective review.
4. **Diary study.** The passenger uses the robot only once, so it is proposed to run it with airport staff.
5. **Open decisions of the experimental design.** List of tasks, variables, number of participants, questionnaires and languages. They are in section 8 of the context for Claude Code.

## Next step for Claude Chat

Draft technique sheets 1 (heuristic evaluation) and 2 (cognitive walkthrough) as samples, with the open sources already located. For the rest, the PDF of Rubin and Chisnell and the class slides are needed.
