Question	
## Show a game with its bookings	
Embedded
db.model_embedded.findOne({}) using simple query
Referenced	
for this we have to use $lookup as we have two documents 

## Show one customer's bookings across all games	
Embedded
for this we have to use $unwind 
Referenced	
it's much easier

## Find bookings in a date range		
Embedded	
we need to use $unwind to get the bookings out
Referenced
its easier
## What if one game gets 100,000 bookings?	
Embedded	
it completely fails as array grows without bound and document can't exceed 16 MB.
Referenced	
its fine and best way for this type of document model
## What if a booking must be cancelled (deleted)?
Embedded
we need to do $pull on an array inside a game	
Referenced	
we can do so easily using deleteOne

Relationship
## 1	A user and their 2-3 saved addresses   
We can use embedded design and its a 1 to few document model
## 2	A game and its tags
We can use embedded design like tags:[...] having one to few relation
## 3	A game and its reservations
Here we have to use referencing specially parent referencing in child document using gameId refernence as reservations can grow over time and its a one to squillions cardinality
## 4	A user and their reservations
here we can use referencing by storing userId in reservations document and reservation can hold both userId nad gameId
## 5	A game and thousands of customer reviews
Reference from the child having gameId in each review with one-to-squillions cardinality
## 6	A blog post and its comments
a few comments can be embedded,but hundreds should be referenced.

# Schema design notes(Day 22)
## 1. The main rule
data that should be read together is stored together, design the schema around how my app reads and updates data, not around normal forms. 

## 2.Cardinality :three types
* One to few 
example: A game's tags, phone number and  can be address like headquater
Design : embedded inside the parent documnet can be a sub document as well
* One to many
example: A product's parts (hundreds, bounded)
Design: Array of '_id' references in the parent
* One to squillions
example: Reservations,reviews of a book,log messages
design:Each child stores the parent's '_id'

## 3.The 6 thumb rules

1. Embed by default, unless there is a good reason not to.
2. If I need to query the child on its own, it should not be embedded.
3. Arrays must not grow without bound. A few hundred items is a warning
   sign, and a document can never be bigger than 16 MB.
4. Two queries (an application-level join) are fine if the reference
   field is indexed.
5. Copy (denormalize) a field only if it is read often and rarely changes.
6. The right design depends on my app's actual queries.

## 5. Dice & Draw  
- Embed: `tags` and `players { min, max }` inside the game.
- Reference: reservations in their own collection with `gameId` and
  `userId`, because I list "my bookings" on their own and they grow over time.
- Copy: `gameTitle` into each reservation, because it is read often
  and rarely changes(denormalization).
- Don't copy: `copiesAvailable`, because it changes on every booking
  and the copies would go stale.
- Index: `gameId` and `userId` on reservations.

## 6. Mistakes or surprises 
- I expected embedded to be easier for "a customer's bookings", but it
  needed `$unwind` and was harder than the referenced version.
- I learned that one document has a 16 MB limit, so unbounded arrays are risky.
