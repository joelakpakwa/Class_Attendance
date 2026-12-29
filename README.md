# Class attendance

This is a web app built with Google Apps Script for students to mark attendance in class and request permission to be absent.

## Origin of the Idea?
One of my lecturers in my undergraduate days - Late Dr. Mfon Udo - would give out class numbers for his course in the first week of resumption (you dare not miss/forget that number), and prints out a structured attendance register where you only sign on your number at each class held. You would relax in class knowing you have a reserved space. So I thought to digitalize his method - hence, my idea.

Additionally, the stress of a student (particularly the freshers in their numbers of a public Nigerian university) having to write on a paper attendance in a class is overwhelming. Sometimes you pay attention to how the attendance register is moving such that you miss lesson points even when you’re present in class. Sometimes too, the attendance register might get torn before it gets to the lecturer. The lecturers too can relate to how increasing the number on the register can be - compared to the actual individual presence.

## Features
- Student accounts with PINs and unique seat numbers
- Time-limited class codes
- Absence requests with lecturer approval
- Present, Excused and Absent register with CSV download

## FAQs
- ### What do we do when there is no network to go online in class?
  Answer: The website has an offline mode for unavailability of network.
- ### what happens to students who may not have smart phones to access the attendance sheet?
  Answer: Those without a smart phone can assess a real time attendance in class.
- ### A student who is not in the class can simply log in and click present with the code you share which they can simply drop in their group chat. So, what guarantees that students who mark present are those who actually attended the class?
   Answer: The register is subject to investigation before or at the end of class. So, I can revoke a seat number not present. However, for a large scale of students (>200), the randomly generated code which works for just one person at a time is picked on your entrance to the class. Yes, the students will always want to play smart since the lecturer might be incapacitated to print different bulk codes for each classes. But there is only a slim probability you would stay at home and use a number someone has not already picked, and you are logged out after three incorrect trials. So there may actually be a present-absentee 😂, but it will be 1 of 10 times, if it happens. 

## Setup
Add the files to an Apps Script project bound to a Google Sheet, set your
own password, run `setup`, and deploy as a web app.
