// The script. Every reply carries: how it lands (tone), whose seat you hear it
// back from (seat), and what that person was thinking (echo).
// Tones: open, sharp, big (talks over / takes over), gone (withdraws).
// `after.open` / `after.hurt` pick the next line from how your last reply landed.
// `silence` is what happens if you say nothing. Sometimes that is the kind thing to do.

export const TONES = {
  open:  { name: 'Steady', hint: 'easy to talk to', line: 'You looked like someone it was safe to talk to.' },
  sharp: { name: 'Sharp', hint: 'all edges', line: 'You had edges. People got careful around you.' },
  big:   { name: 'Towering', hint: 'filling the room', line: 'You filled the room. There wasn’t much left for anyone else.' },
  gone:  { name: 'Barely there', hint: 'fading out', line: 'You faded out, and they had to guess the rest.' }
};

// What the same words turn into at a different volume.
export const VOLUME = {
  open:  { quiet: 'You said it gently enough that I believed it.', loud: 'The words were kind. The volume wasn’t.' },
  sharp: { quiet: 'You said it quietly, which was somehow worse.', loud: 'And you said it loudly enough for everyone.' },
  big:   { quiet: 'You didn’t even need to raise your voice.',     loud: 'You got louder, so I got smaller.' },
  gone:  { quiet: 'I almost missed that you’d spoken.',            loud: 'It sounded like a door closing.' }
};

// Three places, two conversations in each. The place sets the colour and the furniture.
export const PLACES = {
  red:   { title: 'Under pressure', line: 'Blame and credit' },
  amber: { title: 'In a group',     line: 'Who gets the attention' },
  blue:  { title: 'One to one',     line: 'Hearing something hard' }
};

export const ROOMS = {
  red: {
    place: 'red', title: 'The deadline',
    who: 'With Aarav and Rhea',
    brief: 'The deck goes to the panel in two hours and the layout isn’t finished. You thought someone else had it.',
    people: ['Aarav', 'Rhea'],
    beats: [
      {
        lines: [
          { who: 'Aarav', text: 'The deck still isn’t updated. We present in two hours.' },
          { who: 'Rhea', text: 'I thought we agreed yesterday who was doing the final layout.' }
        ],
        replies: [
          { tone: 'sharp', text: 'I did my part. Check your own list before you look at me.', seat: 'Rhea', echo: 'I wasn’t blaming you. I was trying to remember what we’d agreed. I won’t ask again.' },
          { tone: 'big', text: 'It’s not a big deal. I’ll fix it last minute, like always.', seat: 'Aarav', echo: 'I told you I was worried and you told me not to be. I’m still worried. Now I’m on my own with it.' },
          { tone: 'open', text: 'I think we each assumed the other had it. Let’s split what’s left.', seat: 'Rhea', echo: 'I came in ready to defend myself. I didn’t have to.' }
        ],
        silence: { tone: 'gone', seat: 'Aarav', echo: 'I looked over at you and got nothing back. So I decided it was your fault.' }
      },
      {
        after: {
          open: [{ who: 'Aarav', text: 'Okay. I just don’t want us to look unprepared in front of the panel.' }],
          hurt: [{ who: 'Aarav', text: 'Fine. Can we at least not look unprepared in front of the panel?' }]
        },
        replies: [
          { tone: 'big', text: 'I know this panel better than anyone here. Follow my lead.', seat: 'Rhea', echo: 'I’ve presented to them twice. You didn’t ask.' },
          { tone: 'gone', text: 'Just tell me what to do and I’ll do it.', seat: 'Aarav', echo: 'It sounds helpful. But now I’m carrying the plan and you as well.' },
          { tone: 'open', text: 'Which part are you most worried they’ll pick at?', seat: 'Aarav', echo: 'The research section. I’d been waiting for someone to ask.' }
        ],
        silence: { tone: 'gone', seat: 'Aarav', echo: 'I said the thing I’m scared of, and it just sat there on the table.' }
      },
      {
        after: {
          open: [{ who: 'Rhea', text: 'I can take the research slides. I’m slow in that file, though.' }],
          hurt: [{ who: 'Rhea', text: 'I’ll take the research slides, then. I’m slow in that file, so don’t rush me.' }]
        },
        replies: [
          { tone: 'sharp', text: 'Slow how? We have two hours, Rhea.', seat: 'Rhea', echo: 'I told you so you could plan around it. Next time I’ll be slow and not mention it.' },
          { tone: 'big', text: 'Leave it, I’ll do them. It’ll be quicker.', seat: 'Rhea', echo: 'You meant to save time. What I heard was that I’m the thing costing it.' },
          { tone: 'open', text: 'Take them. I’ll sit next to you and do layouts as you finish.', seat: 'Rhea', echo: 'For the first time today, two hours felt like enough.' }
        ],
        silence: { tone: 'gone', seat: 'Rhea', echo: 'I offered something and I admitted something. You answered neither.' }
      }
    ]
  },

  amber: {
    place: 'amber', title: 'The rough idea',
    who: 'With Prachi and Kabir',
    brief: 'Three of you, one campaign, nothing on the wall yet. Prachi doesn’t usually go first. Today she does.',
    people: ['Prachi', 'Kabir'],
    beats: [
      {
        lines: [{ who: 'Prachi', text: 'I started sketching something. It’s really rough, but it begins with the people who already turn up every week.' }],
        replies: [
          { tone: 'big', text: 'Let me stop you there. I’ve got one that’s already mapped out.', seat: 'Prachi', echo: 'There was a second half to that. I folded the page over.' },
          { tone: 'sharp', text: 'Community’s a bit generic, no? Everyone’s doing it.', seat: 'Prachi', echo: 'I told you it was rough so you’d be careful with it.' },
          { tone: 'open', text: 'What made you start with them?', seat: 'Prachi', echo: 'You asked about the idea, not whether it was good. I sat up.' }
        ],
        silence: { tone: 'open', seat: 'Prachi', echo: 'You didn’t jump in. I took that as permission to keep going.' }
      },
      {
        after: {
          open: [
            { who: 'Prachi', text: 'There’s a woman who’s come every week for six years. I thought we could film her talking.' },
            { who: 'Kabir', text: 'How would that look as a post?' }
          ],
          hurt: [
            { who: 'Prachi', text: 'It’s only one woman, who’s come every week for six years. Just her, talking.' },
            { who: 'Kabir', text: 'How would that even work as a post?' }
          ]
        },
        replies: [
          { tone: 'big', text: 'I had almost the same idea months ago. Mine scaled better.', seat: 'Prachi', echo: 'So it was good. It just wasn’t mine any more.' },
          { tone: 'sharp', text: 'Real people take forever to edit. Let’s be realistic.', seat: 'Kabir', echo: 'I’d asked her a question and I wanted her answer. I got yours.' },
          { tone: 'open', text: 'Prachi, you’ve met her. Which moment would you open on?', seat: 'Prachi', echo: 'I knew the answer. I’ve known it for weeks.' }
        ],
        silence: { tone: 'gone', seat: 'Prachi', echo: 'Kabir pushed, you said nothing, and I had to guess whether you hated it.' }
      },
      {
        after: {
          open: [{ who: 'Kabir', text: 'I like it. So do we go with this one?' }],
          hurt: [{ who: 'Kabir', text: 'We have to pick something. Do we go with this one?' }]
        },
        replies: [
          { tone: 'big', text: 'Yes. I’ll write it up and present it.', seat: 'Prachi', echo: 'You said yes to my idea, and then you left with it.' },
          { tone: 'gone', text: 'I don’t mind. Whatever you two want.', seat: 'Kabir', echo: 'I needed a third opinion and got a shrug. If it fails, it’ll be my decision.' },
          { tone: 'open', text: 'Yes, and I think Prachi should be the one to present it.', seat: 'Prachi', echo: 'I’m terrified. I’m also not going to forget you said that.' }
        ],
        silence: { tone: 'gone', seat: 'Kabir', echo: 'I couldn’t tell if that was a yes. We wrote down “maybe”.' }
      }
    ]
  },

  blue: {
    place: 'blue', title: 'After the call',
    who: 'With Neha',
    brief: 'The client call ended four minutes ago. You thought it went well. Neha has asked if you’ve got a second.',
    people: ['Neha'],
    beats: [
      {
        lines: [{ who: 'Neha', text: 'On the call just now, it felt like you talked over them when they raised their concerns.' }],
        replies: [
          { tone: 'sharp', text: 'You could have jumped in, if you felt that strongly.', seat: 'Neha', echo: 'It took me four minutes to decide to tell you. Next time I just won’t.' },
          { tone: 'big', text: 'They didn’t understand the constraints. Somebody had to correct them.', seat: 'Neha', echo: 'You explained the client to me. I was on the call.' },
          { tone: 'open', text: 'I didn’t notice I was doing it. Which part?', seat: 'Neha', echo: 'I had a whole defence ready for when you got annoyed. I put it down.' }
        ],
        silence: { tone: 'gone', seat: 'Neha', echo: 'I couldn’t tell if you were thinking or angry. I started taking it back in my head.' }
      },
      {
        after: {
          open: [{ who: 'Neha', text: 'When they asked if the timeline could move. They went quiet after that.' }],
          hurt: [{ who: 'Neha', text: 'I’m only saying it because they went quiet, right after they asked if the timeline could move.' }]
        },
        replies: [
          { tone: 'big', text: 'Clients always go quiet. They’ll come round when they see it.', seat: 'Neha', echo: 'You might be right. But being that certain is the thing I came to talk about.' },
          { tone: 'gone', text: 'I’m terrible at these. I shouldn’t be leading them.', seat: 'Neha', echo: 'I came with one small thing, and now I’m looking after you.' },
          { tone: 'open', text: 'So they were asking for more time, and I shut the door on it.', seat: 'Neha', echo: 'Yes. That’s exactly what I saw. I didn’t know how to put it.' }
        ],
        silence: { tone: 'gone', seat: 'Neha', echo: 'I gave you the exact moment and waited. I filled the gap with the worst version.' }
      },
      {
        after: {
          open: [{ who: 'Neha', text: 'So what do you want to do about it?' }],
          hurt: [{ who: 'Neha', text: 'Anyway. It’s your account. What do you want to do about it?' }]
        },
        replies: [
          { tone: 'sharp', text: 'Nothing. If they had a problem they’d have said so.', seat: 'Neha', echo: 'They did say so. So did I.' },
          { tone: 'big', text: 'Leave it with me. I’ll smooth it over.', seat: 'Neha', echo: 'You’ll fix it. You still haven’t said what it was.' },
          { tone: 'open', text: 'I’ll write to them today about the timeline. Will you read it first?', seat: 'Neha', echo: 'I came in to criticise you, and I’m leaving as someone you trust with it.' }
        ],
        silence: { tone: 'gone', seat: 'Neha', echo: 'I’ll assume nothing is going to change. I hope I’m wrong.' }
      }
    ]
  },

  credit: {
    place: 'red', title: 'The credit',
    who: 'With Vikram and Rhea',
    brief: 'The panel said yes, and your lead wants to know how it came together. Rhea rebuilt half the slides last night. You know that. Vikram doesn’t.',
    people: ['Vikram', 'Rhea'],
    beats: [
      {
        lines: [{ who: 'Vikram', text: 'They loved it, especially the opening. Whose idea was that?' }],
        replies: [
          { tone: 'big', text: 'That was me, actually. I had it on day one.', seat: 'Rhea', echo: 'You did have it on day one. I’m the one who made it work, at two in the morning.' },
          { tone: 'gone', text: 'Oh, it was nothing really. We got lucky.', seat: 'Vikram', echo: 'I asked a real question. I still don’t know who to thank.' },
          { tone: 'open', text: 'The idea was mine. Rhea’s the one who made it work.', seat: 'Rhea', echo: 'I’d already decided you wouldn’t say it.' }
        ],
        silence: { tone: 'gone', seat: 'Rhea', echo: 'I waited to see if you’d say my name. Then I listened to you not say it.' }
      },
      {
        after: {
          open: [{ who: 'Rhea', text: 'We both did the opening. The middle was a bit of a mess, honestly.' }],
          hurt: [{ who: 'Rhea', text: 'It was a group effort. The middle was a bit of a mess, honestly.' }]
        },
        replies: [
          { tone: 'sharp', text: 'The middle was your section, though.', seat: 'Rhea', echo: 'I kept it vague to protect us both. You put my name on it.' },
          { tone: 'big', text: 'It came together because I kept pushing everyone.', seat: 'Vikram', echo: 'Interesting. Nobody else has mentioned being pushed.' },
          { tone: 'open', text: 'I left that part too late. The mess was mine.', seat: 'Vikram', echo: 'People rarely hand me their mistakes. I believe the rest of what you say more now.' }
        ],
        silence: { tone: 'gone', seat: 'Rhea', echo: 'I admitted something for both of us, and you let me hold it alone.' }
      },
      {
        after: {
          open: [{ who: 'Vikram', text: 'Good. Someone needs to present this upstairs on Friday. Who should it be?' }],
          hurt: [{ who: 'Vikram', text: 'Right. Someone needs to present this upstairs on Friday. Who should it be?' }]
        },
        replies: [
          { tone: 'big', text: 'I should. I know it best.', seat: 'Rhea', echo: 'You might be right. I’d have liked the question to reach me first.' },
          { tone: 'gone', text: 'Whoever you like. I’m easy.', seat: 'Vikram', echo: 'I was offering you something. You handed it back without looking.' },
          { tone: 'open', text: 'Both of us. Rhea, would you want to open?', seat: 'Rhea', echo: 'You asked me, in front of him. That’s the part I’ll remember.' }
        ],
        silence: { tone: 'open', seat: 'Rhea', echo: 'You left a gap, and I put my hand up. I don’t usually.' }
      }
    ]
  },

  news: {
    place: 'amber', title: 'Your news',
    who: 'With Dev and Meher',
    brief: 'Dinner with two old friends. You got the job today and you’re bursting to say so. Nobody has asked yet.',
    people: ['Meher', 'Dev'], dinner: true,
    beats: [
      {
        lines: [{ who: 'Dev', text: 'Sorry I’m quiet. It’s been a horrible week. They let half my team go.' }],
        replies: [
          { tone: 'big', text: 'Ugh, work. Speaking of which, guess who got the job today?', seat: 'Dev', echo: 'I’m happy for you. I really am. I just wasn’t finished being sad yet.' },
          { tone: 'sharp', text: 'At least it wasn’t you, right?', seat: 'Dev', echo: 'It wasn’t me. It was four people I hired.' },
          { tone: 'open', text: 'Half the team? What happened?', seat: 'Dev', echo: 'Everyone else said “that’s awful” and moved on. You asked.' }
        ],
        silence: { tone: 'open', seat: 'Meher', echo: 'You didn’t fill the gap. Dev did, eventually. I think he needed to.' }
      },
      {
        after: {
          open: [{ who: 'Dev', text: 'I had to tell them myself. One of them just kept saying thank you.' }],
          hurt: [{ who: 'Dev', text: 'Anyway. I had to tell them myself. One of them just kept saying thank you.' }]
        },
        replies: [
          { tone: 'big', text: 'That happened to me once. Worse, actually. So what I did was…', seat: 'Dev', echo: 'I was in the room with those four people. Then suddenly I was in yours.' },
          { tone: 'sharp', text: 'You can’t take these things personally.', seat: 'Dev', echo: 'I told you something personal. I’ll try to tell you less of it.' },
          { tone: 'open', text: 'That sounds like the hardest part.', seat: 'Dev', echo: 'It was. I hadn’t known that until you said it.' }
        ],
        silence: { tone: 'gone', seat: 'Dev', echo: 'I looked up and got nothing back, so I reached for the menu.' }
      },
      {
        after: {
          open: [{ who: 'Meher', text: 'I’m glad you told us, Dev. And you? You’ve been smiling at your phone.' }],
          hurt: [{ who: 'Meher', text: 'So. New subject. You’ve been smiling at your phone all night.' }]
        },
        replies: [
          { tone: 'big', text: 'Finally! I got the job. Wait till you hear the salary.', seat: 'Dev', echo: 'I’d have cheered. “Finally” is the word I’ll remember.' },
          { tone: 'gone', text: 'Oh, it’s nothing. Doesn’t matter.', seat: 'Meher', echo: 'So there was something. You didn’t trust us to be sad and happy on the same night.' },
          { tone: 'open', text: 'I got the job. I didn’t want to walk over Dev’s news with it.', seat: 'Dev', echo: 'You held that all evening for me. Now I actually want to celebrate.' }
        ],
        silence: { tone: 'gone', seat: 'Meher', echo: 'You went quiet. Now I’m wondering what you’re keeping from us.' }
      }
    ]
  },

  late: {
    place: 'blue', title: 'Forty minutes late',
    who: 'With Ishaan',
    brief: 'You’re forty minutes late to meet your oldest friend. It’s the third time this month. He’s still at the table.',
    people: ['Ishaan'], cafe: true,
    beats: [
      {
        lines: [{ who: 'Ishaan', text: 'I nearly left. I’ve been sitting here for forty minutes.' }],
        replies: [
          { tone: 'sharp', text: 'Traffic was insane. It’s not like I did it on purpose.', seat: 'Ishaan', echo: 'I know it wasn’t on purpose. I was hoping you’d notice it still happened to me.' },
          { tone: 'big', text: 'You won’t believe the day I’ve had.', seat: 'Ishaan', echo: 'I waited forty minutes, and the first thing I got was your day.' },
          { tone: 'open', text: 'Forty minutes is a long time to sit alone. I’m sorry.', seat: 'Ishaan', echo: 'I had a speech ready. It was about exactly that.' }
        ],
        silence: { tone: 'gone', seat: 'Ishaan', echo: 'No sorry, no reason. I wondered if you’d even noticed the time.' }
      },
      {
        after: {
          open: [{ who: 'Ishaan', text: 'Thanks. It’s the third time this month, though. I feel like the easy one to keep waiting.' }],
          hurt: [{ who: 'Ishaan', text: 'It’s the third time this month. I feel like the easy one to keep waiting.' }]
        },
        replies: [
          { tone: 'sharp', text: 'I’m sorry you feel that way.', seat: 'Ishaan', echo: 'That was a sentence about my feelings. I was talking about your clock.' },
          { tone: 'gone', text: 'You’re right, I’m a terrible friend.', seat: 'Ishaan', echo: 'Now I have to tell you you’re not. I came here to be looked after for once.' },
          { tone: 'open', text: 'I think I do that. I’m late with the people I’m sure of.', seat: 'Ishaan', echo: 'That’s awful, and it’s also sort of a compliment. Thank you for saying it.' }
        ],
        silence: { tone: 'gone', seat: 'Ishaan', echo: 'I’ve been practising that sentence for a week. It’s still hanging there.' }
      },
      {
        after: {
          open: [{ who: 'Ishaan', text: 'So what do we do about it?' }],
          hurt: [{ who: 'Ishaan', text: 'Forget it. Do we just carry on like this?' }]
        },
        replies: [
          { tone: 'big', text: 'Let’s do next Thursday. I’ll pick somewhere near me.', seat: 'Ishaan', echo: 'Near you. Right.' },
          { tone: 'sharp', text: 'Can we not make tonight about this?', seat: 'Ishaan', echo: 'It was about this for forty minutes. You just weren’t here for it.' },
          { tone: 'open', text: 'Next time I’ll come to you, and I’ll be there first.', seat: 'Ishaan', echo: 'I’ll believe it when I see you at the table. I’d really like to see you at the table.' }
        ],
        silence: { tone: 'gone', seat: 'Ishaan', echo: 'I told you it was fine. I’ll probably take longer to say yes next time.' }
      }
    ]
  }
};

// A message worth sending to somebody real, chosen by how you mostly came across.
export const ASK = {
  open:  'Honest question: when we disagree, how do I come across to you?',
  sharp: 'Honest question: do I get sharp with you when I’m stressed? What does it look like from your side?',
  big:   'Honest question: do I leave you enough room when we talk? Tell me about a time I didn’t.',
  gone:  'Honest question: when things get hard, do I go quiet on you? What do you end up assuming?'
};
