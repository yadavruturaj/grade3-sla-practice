// prompts.js: the writing prompts. One a day, when writing is switched on.
//
// There are three kinds, like the kinds of writing taught in Grade 3:
//   'story'   - tell a story (real or made up)
//   'opinion' - say what you think and give reasons
//   'explain' - teach the reader about something
// The app can't mark writing. A grown-up reads it with the checklist and the sample answer.

const WORD_GOAL = 100; // a friendly goal shown under the box, not a rule

const CHECKLISTS = {
  story: [
    'Has a beginning, a middle and an end',
    'Tells who is in the story and where it happens',
    'Uses details and feelings so the reader can picture it',
    'Uses time words like first, then, after that, finally',
    'Has an ending that wraps up the story',
    'Sentences start with a capital letter and end with a period, ? or !',
  ],
  opinion: [
    'Says the opinion clearly at the start',
    'Gives at least two reasons',
    'Explains each reason with an example or detail',
    'Uses linking words like because, also, for example',
    'Ends with a closing sentence',
    'Sentences start with a capital letter and end with a period, ? or !',
  ],
  explain: [
    'Tells the reader the topic at the start',
    'Puts facts or steps in a sensible order',
    'Uses linking words like first, next, also, another',
    'Uses words that fit the topic',
    'Ends with a closing sentence',
    'Sentences start with a capital letter and end with a period, ? or !',
  ],
};

const KIND_NAMES = { story: 'Write a story', opinion: 'Share your opinion', explain: 'Explain' };

const PROMPTS = [
  {
    id: 'tiny-door', kind: 'story',
    prompt: 'One morning, you find a tiny door at the bottom of a tree in your yard. Write a story about what happens when you open it.',
    tips: ['Who opens the door?', 'What is behind it?', 'What problem happens, and how is it solved?'],
    sample: 'One morning I went outside to feed my cat, and I saw a tiny green door at the bottom of our oak tree. I knelt down and knocked. The door creaked open, and a mouse in a red scarf peeked out. "Thank goodness you came," he said. "Our acorn storage is flooded!" I followed him inside, but first I had to drink a cup of shrinking tea. Inside, water was dripping from a crack in the roof. I found a leaf and helped him patch the crack. Then we moved the acorns to a dry room. When I got home, I was my normal size again. Now, every morning, I leave one acorn by the tiny door.',
  },
  {
    id: 'recess', kind: 'opinion',
    prompt: 'Should your school have a longer recess? Write your opinion and give reasons to support it.',
    tips: ['Say yes or no at the start.', 'Give at least two reasons.', 'End with a closing sentence.'],
    sample: 'I think our school should have a longer recess. First, kids need time to move their bodies. After running and playing, it is easier to sit still and listen in class. Also, recess is when we practice being good friends. We learn to take turns, share the ball, and solve arguments. For example, last week my friends and I made up a new game together, and everyone got a turn. Finally, a longer break helps our brains rest so we can learn more after lunch. For all of these reasons, a longer recess would make our school even better.',
  },
  {
    id: 'how-to', kind: 'explain',
    prompt: 'Think of something you know how to do well, like making a sandwich, planting a seed or playing a game. Explain how to do it, step by step.',
    tips: ['Name what you will teach.', 'Use words like first, next, then and last.', 'End with a closing sentence.'],
    sample: 'Making a peanut butter and banana sandwich is easy and tasty. First, get two slices of bread, a jar of peanut butter, a banana, and a butter knife. Next, spread peanut butter on one slice of bread. Make sure it covers the bread all the way to the edges. Then, peel the banana and ask a grown-up to help you slice it into thin circles. Lay the banana slices on top of the peanut butter. Last, put the second slice of bread on top and cut the sandwich in half. Now you have a yummy lunch that gives you lots of energy!',
  },
  {
    id: 'talking-pet', kind: 'story',
    prompt: 'Imagine that your pet, or an animal you would like to have, can talk for one whole day. Write a story about that day.',
    tips: ['What is the first thing the animal says?', 'What do you do together?', 'How does the day end?'],
    sample: 'When I woke up on Saturday, my dog Biscuit was sitting on my bed. "Good morning," he said. "Can we have pancakes?" I almost fell out of bed! All day, Biscuit told me things I never knew. He said the squirrel in our yard teases him every day, and that he hates bath time because the soap tickles his nose. In the afternoon, we went to the park, and he told me which dogs were his best friends. At bedtime, Biscuit yawned and said, "Thank you for taking care of me." The next morning, he could only bark again, but I knew exactly what he meant.',
  },
  {
    id: 'best-season', kind: 'opinion',
    prompt: 'Which season is the best: winter, spring, summer or fall? Write your opinion and give at least two reasons.',
    tips: ['Name your favorite season at the start.', 'Give two or three reasons with examples.', 'End by saying your opinion again in new words.'],
    sample: 'In my opinion, fall is the best season of the year. One reason is the weather. It is not too hot and not too cold, so I can play outside all afternoon in a light jacket. Another reason is the beautiful leaves. The trees turn red, orange, and yellow, and I love jumping in big piles of leaves with my brother. Also, fall has some of my favorite holidays, like Halloween and Thanksgiving. I get to dress up and eat delicious food with my family. That is why fall is the greatest season of all.',
  },
  {
    id: 'animal-report', kind: 'explain',
    prompt: 'Choose an animal you know about. Explain where it lives, what it eats and one interesting fact about it.',
    tips: ['Name the animal in your first sentence.', 'Give each fact its own sentence or two.', 'End with a closing sentence.'],
    sample: 'Penguins are birds that cannot fly, but they are amazing swimmers. Most penguins live in the southern half of the world, and some live on the ice of Antarctica. Penguins eat fish, squid, and tiny sea animals called krill. They use their flippers like wings to "fly" through the water and catch their food. One interesting fact is that emperor penguin fathers keep their egg warm on their feet for about two months while the mothers go out to sea to find food. Penguins may not fly in the sky, but they are experts in the sea.',
  },
  {
    id: 'brave', kind: 'story',
    prompt: 'Write a real or made-up story about a time when someone was brave.',
    tips: ['Who is the brave person?', 'What made it scary?', 'How did they feel at the end?'],
    sample: 'Last summer, my cousin Ana was scared to jump off the diving board. She climbed the ladder three times, and three times she climbed back down. Her knees were shaking. I swam over and said, "I will be right here when you come up." Ana took a deep breath, walked to the end of the board, and held her nose. Then she jumped! She made a huge splash. When she came up, she was laughing. "Again!" she shouted. By the end of the day, Ana had jumped ten times. I learned that being brave does not mean you are not scared. It means you try anyway.',
  },
  {
    id: 'class-pet', kind: 'opinion',
    prompt: 'Should every classroom have a class pet? Write your opinion and give reasons to support it.',
    tips: ['Say yes or no at the start.', 'Give at least two reasons.', 'Think about what a pet needs.'],
    sample: 'I believe every classroom should have a class pet. First, a pet teaches students to be responsible. Each week, different students could feed the pet and clean its cage. Second, a pet helps us learn about science. We could watch how a fish swims or how a hamster builds its nest, and then write about it. Also, a class pet can make the room feel calm and happy, especially on hard days. A pet does need care on weekends, so families could take turns bringing it home. Because a pet helps us learn and grow, every class should have one.',
  },
];

function promptById(id) {
  return PROMPTS.find(p => p.id === id);
}
