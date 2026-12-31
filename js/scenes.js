// The script. Every reply carries: how it lands (tone), whose seat you hear it
// back from (seat), and what that person was thinking (echo).
// Tones: open, sharp, big (talks over / takes over), gone (withdraws).
// `after.open` / `after.hurt` pick the next line from how your last reply landed.
// `silence` is what happens if you say nothing. Sometimes that is the kind thing to do.

export const TONES = {
  open:  { name: 'Steady',       line: 'You looked like someone it was safe to talk to.' },
  sharp: { name: 'Sharp',        line: 'You had edges. People got careful around you.' },
  big:   { name: 'Towering',     line: 'You filled the room. There wasn’t much left for anyone else.' },
  gone:  { name: 'Barely there', line: 'You faded out, and they had to guess the rest.' }
};

// What the same words turn into at a different volume.
export const VOLUME = {
  open:  { quiet: 'You said it gently enough that I believed it.', loud: 'The words were kind. The volume wasn’t.' },
  sharp: { quiet: 'You said it quietly, which was somehow worse.', loud: 'And you said it loudly enough for everyone.' },
  big:   { quiet: 'You didn’t even need to raise your voice.',     loud: 'You got louder, so I got smaller.' },
  gone:  { quiet: 'I almost missed that you’d spoken.',            loud: 'It sounded like a door closing.' }
};

export const ROOMS = {
  red: {
    title: 'The deadline',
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
    title: 'The rough idea',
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
    title: 'After the call',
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
  }
};
