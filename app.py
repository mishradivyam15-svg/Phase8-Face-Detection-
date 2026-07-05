import cv2

face_cascade = cv2.CascadeClassifier(r"Phase8(Face Detection)\haarcascade_frontalface_default.xml")

cap=cv2.VideoCapture(0)

while True:
    ret,frame=cap.read()

    gray = cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY)

    faces=face_cascade.detectMultiScale(gray,1.1,5)
    """
    detectMultiScale
    1.1->It is a scale factor and its not to slow and zooms at various to confirm check if its a face or not
    5->minNeighbours(Kitne jyada strong clues chiyea before saying that yes its a face)
    """
    for (x, y, w, h) in faces:
        cv2.rectangle(frame ,(x,y),(x+w,y+h),(0,255,0),2)#Where w and h are the width and the height of the face
    cv2.imshow("Webcam face decetin",frame)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break
cap.release()
cv2.destroyAllWindows()